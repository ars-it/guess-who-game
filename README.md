# Akinator Game

A full-stack Next.js 14 application with an Express.js backend for playing the Akinator game - where players think of a person and the AI tries to guess who it is through yes/no questions.

## Features

- **Frontend**: Modern React/Next.js 14 with TypeScript and TailwindCSS
- **Backend**: Express.js server with TypeScript
- **Database**: SQLite with Prisma ORM for data persistence
- **AI Integration**: OpenAI GPT-3.5-turbo for intelligent responses
- **Game Logic**: Persistent storage for players, questions, and guesses
- **Chat Interface**: Real-time chat UI for asking questions
- **Mobile-Friendly**: Responsive design that works on all devices
- **Session Management**: Player sessions with unique IDs
- **Question Limit**: Maximum 21 questions per game
- **Guess System**: Players can submit their final guess
- **Admin Panel**: Complete admin dashboard for game management

## Tech Stack

- **Frontend**: Next.js 14, React 19, TypeScript, TailwindCSS
- **Backend**: Express.js, TypeScript, CORS, Body-parser
- **Database**: SQLite, Prisma ORM
- **AI**: OpenAI GPT-3.5-turbo
- **Development**: Concurrently for running both servers

## Project Structure

```
akinator/
├── src/
│   └── app/
│       ├── page.tsx          # Landing page with name input
│       ├── game/page.tsx     # Game page with chat interface
│       ├── admin/page.tsx    # Admin panel for game management
│       ├── layout.tsx        # Root layout
│       └── globals.css       # Global styles
├── server/
│   ├── index.ts             # Express.js server with Prisma integration
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   ├── migrations/      # Database migrations
│   │   └── dev.db          # SQLite database file
│   ├── package.json         # Server dependencies
│   └── tsconfig.json        # TypeScript config
├── package.json             # Main dependencies
└── README.md               # Documentation
```

## Database Schema

The application uses Prisma ORM with SQLite for data persistence:

```prisma
model TargetPerson {
  id        Int      @id @default(autoincrement())
  name      String
  createdAt DateTime @default(now())
}

model Player {
  id        Int       @id @default(autoincrement())
  name      String
  sessionId String    @unique
  createdAt DateTime  @default(now())
  questions Question[]
  guesses   Guess[]
}

model Question {
  id        Int      @id @default(autoincrement())
  text      String
  answer    String
  playerId  Int
  createdAt DateTime @default(now())
  player    Player   @relation(fields: [playerId], references: [id], onDelete: Cascade)
}

model Guess {
  id         Int      @id @default(autoincrement())
  guessText  String
  playerId   Int
  createdAt  DateTime @default(now())
  player     Player   @relation(fields: [playerId], references: [id], onDelete: Cascade)
}
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenAI API key (optional - will use mock responses if not provided)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd akinator
   ```

2. **Install dependencies**
   ```bash
   # Install main project dependencies
   npm install
   
   # Install server dependencies
   cd server
   npm install
   cd ..
   ```

3. **Set up the database**
   ```bash
   # Navigate to server directory
   cd server
   
   # Generate Prisma client
   npx prisma generate
   
   # Run database migrations
   npx prisma migrate dev --name init
   
   # Go back to main directory
   cd ..
   ```

4. **Set up environment variables (optional)**
   
   Create a `.env` file in the `server` directory:
   ```bash
   # OpenAI API Configuration
   OPENAI_API_KEY=your_openai_api_key_here
   
   # Server Configuration
   PORT=3001
   ```
   
   **Note**: If you don't provide an OpenAI API key, the application will run in mock mode with random responses.

5. **Start the development servers**
   ```bash
   # Run both frontend and backend concurrently
   npm run dev:full
   ```

   Or run them separately:
   ```bash
   # Terminal 1 - Frontend (Next.js)
   npm run dev
   
   # Terminal 2 - Backend (Express.js)
   npm run server
   ```

6. **Open your browser**
   - Frontend: http://localhost:3000
   - Backend: http://localhost:3001
   - Admin Panel: http://localhost:3000/admin

## Database Operations

### Prisma Commands

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name <migration_name>

# Reset database
npx prisma migrate reset

# View database in Prisma Studio
npx prisma studio

# Push schema changes (for development)
npx prisma db push
```

### Database Management

- **SQLite**: Used for local development (stored in `server/prisma/dev.db`)
- **Migrations**: All schema changes are versioned in `server/prisma/migrations/`
- **Production**: Can be easily switched to PostgreSQL by updating `DATABASE_URL`

## API Endpoints

### Backend API (Port 3001)

- `POST /api/set-target` - Set the target person (admin only)
  - Body: `{ "target": "Albert Einstein" }` or `{ "target_person": "Albert Einstein" }`
  - Response: `{ "message": "Target person set successfully", "target": "Albert Einstein" }`

- `GET /api/get-target` - Get the current target person (LLM use only)
  - Response: `{ "target": "Albert Einstein" }`

- `POST /api/store-player` - Store player name and generate session ID
  - Body: `{ "name": "John Doe" }`
  - Response: `{ "name": "John Doe", "session_id": "abc123def456" }`

- `POST /api/chat` - Send a question and get an AI response
  - Body: `{ "question": "Is this person a scientist?", "session_id": "abc123def456" }`
  - Response: `{ "response": "Yes", "question": "Is this person a scientist?", "player": "John Doe", "questionsLeft": 20 }`

- `POST /api/guess` - Submit final guess
  - Body: `{ "session_id": "abc123def456", "guess": "Albert Einstein" }`
  - Response: `{ "message": "Guess received! The admin will review results.", "player": "John Doe", "guess": "Albert Einstein" }`

- `GET /api/get-players` - Get all players and their game data (admin only)
  - Response: `{ "players": [...] }`

- `POST /api/reset-game` - Reset the game (clear all data) (admin only)
  - Response: `{ "message": "Game reset successfully" }`

## Game Flow

1. **Landing Page**: Player enters their name and clicks "Start Game"
2. **Player Registration**: Backend generates a unique session ID and stores player info in database
3. **Game Page**: Player is redirected to the chat interface
4. **Chat Interface**: Player can ask up to 21 yes/no questions about their chosen person
5. **AI Responses**: Backend uses OpenAI GPT-3.5-turbo for intelligent responses
6. **Question Counter**: Frontend tracks and displays remaining questions
7. **Final Guess**: After 21 questions, player can submit their final guess
8. **Results**: Guess is stored in database for admin review

## Admin Panel

The admin panel provides comprehensive game management capabilities:

### Access
- **URL**: http://localhost:3000/admin
- **Password**: `admin123` (hardcoded for development)

### Features
1. **Authentication**: Simple password-based login with localStorage persistence
2. **Target Management**: Set and view the current target person
3. **Player Monitoring**: Real-time table showing:
   - Player names
   - Questions asked (out of 21)
   - Last question asked
   - Final guess (if submitted)
   - Timestamp of joining
4. **Game Reset**: Clear all game data (target, players, questions, guesses)
5. **Auto-refresh**: Player table updates every 5 seconds
6. **Mobile-friendly**: Responsive design for all devices

## Database Integration

### Key Features
- **Persistent Storage**: All game data is stored in SQLite database
- **Relationships**: Proper foreign key relationships between tables
- **Cascade Deletes**: Automatic cleanup when players are deleted
- **Migrations**: Version-controlled database schema changes
- **Type Safety**: Full TypeScript support with Prisma client

### Data Models
- **TargetPerson**: Stores the current target person for the game
- **Player**: Stores player information with unique session IDs
- **Question**: Stores all questions and answers linked to players
- **Guess**: Stores final guesses linked to players

## Development

### Running in Development Mode

```bash
# Run both servers with hot reload
npm run dev:full
```

### Building for Production

```bash
# Build the frontend
npm run build

# Start the production server
npm start
```

### Server Development

```bash
# Run only the backend server
cd server
npm run dev
```

### Database Development

```bash
# View database in Prisma Studio
cd server
npx prisma studio

# Reset database
npx prisma migrate reset

# Create new migration
npx prisma migrate dev --name <migration_name>
```

## Environment Variables

The backend server uses the following environment variables:
- `PORT` - Server port (default: 3001)
- `OPENAI_API_KEY` - OpenAI API key (optional)
- `DATABASE_URL` - Database connection string (for production)

## Deployment

### Production Database Setup

For production deployment, update the `DATABASE_URL` in your environment variables:

```bash
# For PostgreSQL
DATABASE_URL="postgresql://username:password@localhost:5432/akinator"

# For SQLite (development)
DATABASE_URL="file:./dev.db"
```

### Migration Strategy

1. **Development**: Use `npx prisma migrate dev` for schema changes
2. **Production**: Use `npx prisma migrate deploy` for production migrations
3. **Backup**: Always backup database before running migrations

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Future Enhancements

- [ ] Add user authentication
- [ ] Implement game history
- [ ] Add multiplayer support
- [ ] Create admin dashboard
- [ ] Add sound effects and animations
- [ ] Implement game statistics
- [ ] Add different AI models
- [ ] Implement question suggestions
- [ ] Add admin user management
- [ ] Implement game analytics
- [ ] Add export functionality for game data
- [ ] Switch to PostgreSQL for production
- [ ] Add database backup functionality
- [ ] Implement data archiving
