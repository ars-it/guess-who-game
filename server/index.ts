import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import NodeCache from 'node-cache';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Prisma client with connection pooling
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// Initialize cache for target person and frequent queries
const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes cache

// Initialize OpenAI client
let openai: OpenAI | null = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
} else {
  console.warn('Warning: OPENAI_API_KEY not found in environment variables. Using mock responses.');
}

// Production middleware
app.use(helmet()); // Security headers
app.use(compression()); // Response compression
app.use(morgan('combined')); // Request logging

// CORS configuration for production
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? [process.env.FRONTEND_URL || 'https://your-domain.com'].filter(Boolean)
    : ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(bodyParser.json({ limit: '10mb' }));

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // limit each IP to 10 chat requests per minute
  message: 'Too many questions, please slow down.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(generalLimiter);

// Generate session ID
function generateSessionId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// Helper function to get cached target person
async function getCachedTargetPerson(): Promise<{ id: number; name: string; createdAt: Date } | null> {
  const cacheKey = 'current_target';
  let target = cache.get(cacheKey) as { id: number; name: string; createdAt: Date } | undefined;
  
  if (!target) {
    const dbTarget = await prisma.targetPerson.findFirst({
      orderBy: { createdAt: 'desc' }
    });
    if (dbTarget) {
      target = dbTarget;
      cache.set(cacheKey, target);
    }
  }
  
  return target || null;
}

// Helper function to clear target cache
function clearTargetCache() {
  cache.del('current_target');
}

// Routes
app.post('/api/set-target', async (req, res) => {
  try {
    const { target, target_person } = req.body;
    const targetValue = target || target_person;
    
    if (!targetValue || typeof targetValue !== 'string' || targetValue.trim().length === 0) {
      return res.status(400).json({ error: 'Valid target person name is required' });
    }

    // Sanitize input
    const sanitizedTarget = targetValue.trim().substring(0, 255);

    // Clear existing target and create new one
    await prisma.targetPerson.deleteMany();
    const newTarget = await prisma.targetPerson.create({
      data: {
        name: sanitizedTarget,
      },
    });

    // Clear cache to ensure fresh data
    clearTargetCache();
    
    // Pre-cache the new target
    cache.set('current_target', newTarget);

    console.log(`Target person set: ${newTarget.name}`);
    res.json({ message: 'Target person set successfully', target: newTarget.name });
  } catch (error) {
    console.error('Error setting target:', error);
    res.status(500).json({ error: 'Failed to set target person' });
  }
});

app.get('/api/get-target', async (req, res) => {
  try {
    const target = await prisma.targetPerson.findFirst({
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!target) {
      return res.status(404).json({ error: 'No target person set' });
    }

    res.json({ target: target.name });
  } catch (error) {
    console.error('Error getting target:', error);
    res.status(500).json({ error: 'Failed to get target person' });
  }
});

app.post('/api/store-player', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Player name is required' });
    }
    
    const sessionId = generateSessionId();
    const player = await prisma.player.create({
      data: {
        name,
        sessionId,
      },
    });
    
    res.json({ name: player.name, session_id: player.sessionId });
  } catch (error) {
    console.error('Error storing player:', error);
    res.status(500).json({ error: 'Failed to store player' });
  }
});

app.get('/api/get-players', async (req, res) => {
  try {
    const players = await prisma.player.findMany({
      include: {
        questions: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        guesses: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const playersData = players.map(player => {
      const lastQuestion = player.questions.length > 0 ? player.questions[0].text : null;
      const guess = player.guesses.length > 0 ? player.guesses[0].guessText : null;
      
      // Calculate time taken if game is completed
      let timeTaken = null;
      if (player.gameCompletedAt) {
        timeTaken = Math.round((new Date(player.gameCompletedAt).getTime() - new Date(player.createdAt).getTime()) / 1000 / 60); // in minutes
      }
      
      return {
        name: player.name,
        session_id: player.sessionId,
        questionsAsked: player.questions.length,
        lastQuestion,
        guess,
        timestamp: player.createdAt,
        gameCompletedAt: player.gameCompletedAt,
        timeTaken,
      };
    });
    
    res.json({ players: playersData });
  } catch (error) {
    console.error('Error getting players:', error);
    res.status(500).json({ error: 'Failed to get players' });
  }
});

app.post('/api/reset-game', async (req, res) => {
  try {
    // Clear all data using transactions
    await prisma.$transaction([
      prisma.guess.deleteMany(),
      prisma.question.deleteMany(),
      prisma.player.deleteMany(),
      prisma.targetPerson.deleteMany(),
    ]);
    
    res.json({ message: 'Game reset successfully' });
  } catch (error) {
    console.error('Error resetting game:', error);
    res.status(500).json({ error: 'Failed to reset game' });
  }
});

app.post('/api/chat', chatLimiter, async (req, res) => {
  try {
    const { question, session_id } = req.body;
    
    // Input validation and sanitization
    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({ error: 'Valid question is required' });
    }
    
    if (!session_id || typeof session_id !== 'string') {
      return res.status(400).json({ error: 'Valid session ID is required' });
    }

    // Sanitize question input
    const sanitizedQuestion = question.trim().substring(0, 500);
    
    // Check if player exists
    const player = await prisma.player.findUnique({
      where: { sessionId: session_id },
      include: {
        questions: true,
        guesses: true,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // Check if game is already completed
    if (player.gameCompletedAt || player.guesses.length > 0) {
      return res.json({ 
        response: "Game is already completed. You cannot ask more questions.",
        question: null,
        player: player.name,
        questionsLeft: 0,
        gameCompleted: true
      });
    }

    // Check if target person is set (using cache)
    const target = await getCachedTargetPerson();

    if (!target) {
      return res.status(404).json({ error: 'No target person set' });
    }

    // Check if player has already asked 21 questions
    const questionCount = player.questions.length;
    if (questionCount >= 21) {
      return res.json({ 
        response: "You have reached the maximum of 21 questions. Please make your guess now.",
        question,
        player: player.name,
        questionsLeft: 0,
        gameCompleted: false
      });
    }

    let answer: string;

    if (openai) {
      // Call OpenAI API
      const systemPrompt = `You are a quiz master. The target person is: ${target.name}.
Only answer questions with "Yes" or "No" — do not give any other details. 
If the question feels incomplete, assume relevant details from its context and provide a "Yes" or "No".
If the question is not answerable straightforwardly with Yes or No, analyse the question in depth and give a "Yes" or "No".
In any context, your answer should be a "Yes" or "No", that befits the question.
Never reveal the target person directly.`;

      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: question }
        ],
        max_tokens: 10,
        temperature: 0.1,
      });

      answer = completion.choices[0]?.message?.content?.trim() || "I'm not sure.";
    } else {
      // Fallback mock responses
      const responses = ['Yes', 'No', 'Maybe', 'Probably', 'Probably not'];
      answer = responses[Math.floor(Math.random() * responses.length)];
    }

    // Store the question and answer
    await prisma.question.create({
      data: {
        text: question,
        answer,
        playerId: player.id,
      },
    });

    res.json({ 
      response: answer,
      question,
      player: player.name,
      questionsLeft: 21 - (questionCount + 1),
      gameCompleted: false
    });
  } catch (error) {
    console.error('Error in chat:', error);
    res.status(500).json({ error: 'Failed to process chat request' });
  }
});

app.post('/api/guess', async (req, res) => {
  try {
    const { session_id, guess } = req.body;
    
    if (!session_id) {
      return res.status(400).json({ error: 'Session ID is required' });
    }
    
    if (!guess) {
      return res.status(400).json({ error: 'Guess is required' });
    }
    
    // Check if player exists
    const player = await prisma.player.findUnique({
      where: { sessionId: session_id },
      include: {
        questions: true,
        guesses: true,
      },
    });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // Check if player has already submitted a guess
    if (player.guesses.length > 0) {
      return res.status(400).json({ error: 'Player has already submitted a guess' });
    }

    // Check if game is already completed
    if (player.gameCompletedAt) {
      return res.status(400).json({ error: 'Game is already completed' });
    }

    // Store the guess and mark game as completed
    const [newGuess] = await Promise.all([
      prisma.guess.create({
        data: {
          guessText: guess,
          playerId: player.id,
        },
      }),
      prisma.player.update({
        where: { id: player.id },
        data: {
          gameCompletedAt: new Date(),
        },
      }),
    ]);

    // Calculate game statistics
    const questionsAsked = player.questions.length;
    const timeTaken = player.gameCompletedAt ? 
      Math.round((new Date(player.gameCompletedAt).getTime() - new Date(player.createdAt).getTime()) / 1000 / 60) : 0; // in minutes
    
    res.json({ 
      message: "Guess submitted! Game completed.",
      player: player.name,
      guess,
      questionsAsked,
      timeTaken,
      gameCompleted: true
    });
  } catch (error) {
    console.error('Error storing guess:', error);
    res.status(500).json({ error: 'Failed to store guess' });
  }
});

// Health check endpoint for production monitoring
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Database health check
app.get('/health/db', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'database healthy' });
  } catch (error) {
    console.error('Database health check failed:', error);
    res.status(503).json({ status: 'database unhealthy', error: 'Database connection failed' });
  }
});

// Server-Sent Events endpoint for real-time admin updates
app.get('/api/admin/events', (req, res) => {
  // Set headers for SSE
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Cache-Control'
  });

  // Send initial connection event
  res.write('data: {"type": "connected", "message": "Admin events connected"}\n\n');

  // Function to send player updates
  const sendPlayerUpdate = async () => {
    try {
      const players = await prisma.player.findMany({
        include: {
          questions: {
            orderBy: { createdAt: 'desc' },
            take: 5
          },
          guesses: {
            orderBy: { createdAt: 'desc' },
            take: 1
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      const target = await getCachedTargetPerson();
      
      const updateData = {
        type: 'players_update',
        players: players.map(player => ({
          ...player,
          createdAt: player.createdAt.toISOString(),
          gameCompletedAt: player.gameCompletedAt?.toISOString() || null,
          questions: player.questions.map(q => ({
            ...q,
            createdAt: q.createdAt.toISOString()
          })),
          guesses: player.guesses.map(g => ({
            ...g,
            createdAt: g.createdAt.toISOString()
          }))
        })),
        target: target?.name || null,
        timestamp: new Date().toISOString()
      };

      res.write(`data: ${JSON.stringify(updateData)}\n\n`);
    } catch (error) {
      console.error('Error sending player update:', error);
      res.write(`data: {"type": "error", "message": "Failed to fetch player data"}\n\n`);
    }
  };

  // Send updates every 3 seconds (reduced from 5 seconds for better UX)
  const interval = setInterval(sendPlayerUpdate, 3000);
  
  // Send initial update
  sendPlayerUpdate();

  // Clean up on client disconnect
  req.on('close', () => {
    clearInterval(interval);
    res.end();
  });

  req.on('aborted', () => {
    clearInterval(interval);
    res.end();
  });
});

// Analytics endpoint for usage statistics
app.get('/api/analytics', async (req, res) => {
  try {
    const [
      totalPlayers,
      completedGames,
      totalQuestions,
      avgQuestionsPerGame,
      recentActivity
    ] = await Promise.all([
      prisma.player.count(),
      prisma.player.count({ where: { gameCompletedAt: { not: null } } }),
      prisma.question.count(),
      prisma.question.aggregate({ _avg: { id: true } }),
      prisma.player.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { name: true, createdAt: true, gameCompletedAt: true }
      })
    ]);

    const completionRate = totalPlayers > 0 ? (completedGames / totalPlayers * 100).toFixed(1) : '0';

    res.json({
      totalPlayers,
      completedGames,
      totalQuestions,
      completionRate: `${completionRate}%`,
      avgQuestionsPerGame: avgQuestionsPerGame._avg?.id || 0,
      recentActivity: recentActivity.map(player => ({
        ...player,
        createdAt: player.createdAt.toISOString(),
        gameCompletedAt: player.gameCompletedAt?.toISOString() || null
      }))
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  if (!openai) {
    console.log('⚠️  Running in mock mode - set OPENAI_API_KEY environment variable to enable AI responses');
  }
});
