'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/config';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export default function GamePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [questionsLeft, setQuestionsLeft] = useState(21);
  const [showGuessInput, setShowGuessInput] = useState(false);
  const [guessInput, setGuessInput] = useState('');
  const [isSubmittingGuess, setIsSubmittingGuess] = useState(false);
  const [gameCompleted, setGameCompleted] = useState(false);
  const [gameStats, setGameStats] = useState<{questionsAsked: number, timeTaken: number} | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    // Check if player data exists in localStorage
    const storedName = localStorage.getItem('playerName');
    const storedSessionId = localStorage.getItem('sessionId');
    
    if (!storedName || !storedSessionId) {
      router.push('/');
      return;
    }

    setPlayerName(storedName);
    setSessionId(storedSessionId);

    // Add welcome message
    setMessages([
      {
        id: '1',
        text: `Welcome, ${storedName}! I'm thinking of a person (real or fictional). Ask me yes/no questions to figure out who it is! You have 21 questions remaining.`,
        isUser: false,
        timestamp: new Date(),
      },
    ]);
  }, [router]);

  useEffect(() => {
    // Scroll to bottom when new messages are added
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading || questionsLeft <= 0 || gameCompleted) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: inputText.trim(),
          session_id: sessionId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
      
      // Update questions left and check game completion
      if (data.questionsLeft !== undefined) {
        setQuestionsLeft(data.questionsLeft);
        if (data.questionsLeft <= 0) {
          setShowGuessInput(true);
        }
      }
      
      // Check if game is completed
      if (data.gameCompleted) {
        setGameCompleted(true);
        setShowGuessInput(false);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I encountered an error. Please try again.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitGuess = async () => {
    if (!guessInput.trim() || isSubmittingGuess || gameCompleted) return;

    setIsSubmittingGuess(true);
    try {
      const response = await fetch('http://localhost:3001/api/guess', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          guess: guessInput.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit guess');
      }

      const data = await response.json();
      
      const guessMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: `Guess submitted: ${guessInput.trim()}. ${data.message}`,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, guessMessage]);
      setGuessInput('');
      setShowGuessInput(false);
      setGameCompleted(true);
      
      // Store game statistics
      if (data.questionsAsked !== undefined && data.timeTaken !== undefined) {
        setGameStats({
          questionsAsked: data.questionsAsked,
          timeTaken: data.timeTaken
        });
      }
    } catch (error) {
      console.error('Error submitting guess:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I encountered an error submitting your guess. Please try again.',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsSubmittingGuess(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (showGuessInput) {
        handleSubmitGuess();
      } else {
        handleSendMessage();
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('playerName');
    localStorage.removeItem('sessionId');
    router.push('/');
  };

  if (!playerName || !sessionId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="app-card-header p-6 rounded-t-2xl">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          </div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen app-background flex flex-col">
      {/* Header */}
      <div className="app-card-header shadow-sm border-b border-gray-200 px-4 py-3">
        <div className="flex justify-between items-center max-w-4xl mx-auto">
          <div>
            <h1 className="text-2xl font-bold text-white">🎯 Guess Who!</h1>
            <p className="text-sm text-blue-100">Playing as {playerName}</p>
          </div>
          <div className="flex items-center space-x-4">
            {gameCompleted ? (
              <div className="text-sm text-green-100 bg-green-500/80 px-3 py-1 rounded-full">
                Game Completed
              </div>
            ) : !showGuessInput && (
              <div className="text-sm text-blue-100 bg-blue-500/80 px-3 py-1 rounded-full">
                Questions left: <span className="font-semibold text-white">{questionsLeft}</span>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm text-blue-100 hover:text-white hover:bg-blue-600/80 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full p-4">
        <div className="app-card rounded-2xl shadow-xl w-full h-[80vh] flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                    message.isUser
                      ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'
                      : 'bg-gradient-to-br from-gray-50 to-gray-100 text-gray-800 border border-gray-200'
                  }`}
                >
                  <p className="text-sm">{message.text}</p>
                  <p className={`text-xs mt-1 ${
                    message.isUser ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 text-gray-800 px-4 py-2 rounded-2xl border border-gray-200">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-orange-200 p-4">
            {gameCompleted ? (
              <div className="space-y-3">
                <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-green-800 mb-2">🎉 Game Completed!</h3>
                  {gameStats && (
                    <div className="text-sm text-green-700">
                      <p>Questions asked: <span className="font-semibold">{gameStats.questionsAsked}</span></p>
                      <p>Time taken: <span className="font-semibold">{gameStats.timeTaken} minutes</span></p>
                    </div>
                  )}
                  <p className="text-sm text-green-600 mt-2">
                    Your guess has been submitted. The admin will review the results.
                  </p>
                </div>
              </div>
            ) : showGuessInput ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-600 text-center">
                  You've used all 21 questions! Now make your guess:
                </p>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={guessInput}
                    onChange={(e) => setGuessInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Enter your guess..."
                    className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors text-gray-900 bg-white/90 backdrop-blur-sm"
                    disabled={isSubmittingGuess}
                  />
                  <button
                    onClick={handleSubmitGuess}
                    disabled={isSubmittingGuess || !guessInput.trim()}
                    className="px-6 py-2 btn-secondary rounded-lg font-medium focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmittingGuess ? 'Submitting...' : '🎯 Make Your Guess'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask a yes/no question..."
                    className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-gray-900 bg-white/90 backdrop-blur-sm"
                    disabled={isLoading || questionsLeft <= 0}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={isLoading || !inputText.trim() || questionsLeft <= 0}
                    className="px-6 py-2 btn-primary rounded-lg font-medium focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Send
                  </button>
                </div>
                <div className="flex justify-center">
                  <button
                    onClick={() => setShowGuessInput(true)}
                    className="px-4 py-2 bg-white/20 text-white rounded-lg font-medium hover:bg-white/30 focus:ring-2 focus:ring-white/50 focus:ring-offset-2 transition-colors"
                  >
                    🎯 Make a Guess Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
