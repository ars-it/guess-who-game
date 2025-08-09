'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/config';

export default function Home() {
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const router = useRouter();

  const handleStartGame = () => {
    if (!name.trim()) {
      alert('Please enter your name');
      return;
    }
    setShowRules(true);
  };

  const handleProceedToGame = async () => {
    setShowRules(false);
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/store-player', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (!response.ok) {
        throw new Error('Failed to store player');
      }

      const data = await response.json();
      
      // Store in localStorage
      localStorage.setItem('playerName', data.name);
      localStorage.setItem('sessionId', data.session_id);
      
      // Redirect to game page
      router.push('/game');
    } catch (error) {
      console.error('Error starting game:', error);
      alert('Failed to start game. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen app-background flex items-center justify-center p-4">
      <div className="app-card rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-blue-600 mb-2">🎯 Guess Who!</h1>
          <p className="text-gray-700">Think of a person and I'll try to guess who it is!</p>
          <div className="mt-4 text-sm text-blue-500">
            <p>🧠 AI-Powered Guessing Game</p>
          </div>
        </div>
        
        <div className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Enter your name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-gray-900 bg-white/90 backdrop-blur-sm"
              onKeyPress={(e) => e.key === 'Enter' && handleStartGame()}
            />
          </div>
          
          <button
            onClick={handleStartGame}
            disabled={isLoading || !name.trim()}
            className="w-full btn-primary py-3 px-6 rounded-lg font-medium focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Starting...' : '🎮 Start Game'}
          </button>
        </div>
      </div>

      {/* Rules Modal */}
      {showRules && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="app-card rounded-2xl shadow-2xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-blue-600 mb-2">🎯 Game Rules</h2>
              <p className="text-lg text-gray-700">Welcome to Guess Who!</p>
            </div>
            
            <div className="space-y-6 text-left">
              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                <h3 className="text-xl font-semibold text-blue-800 mb-2">🎮 How to Play</h3>
                <ul className="space-y-2 text-gray-700">
                  <li>• <strong>Think of a person</strong> (real or fictional) that the admin has set as the target</li>
                  <li>• <strong>Ask yes/no questions</strong> to confirm the AI knows who you're thinking of</li>
                  <li>• The AI will answer based on the target person the admin has chosen</li>
                  <li>• After your questions, make your final guess!</li>
                </ul>
              </div>

              <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
                <h3 className="text-xl font-semibold text-blue-800 mb-2">⏱️ Game Constraints</h3>
                <ul className="space-y-2 text-gray-700">
                  <li>• <strong>Question Limit:</strong> Maximum 21 questions per game</li>
                  <li>• <strong>Question Type:</strong> Only yes/no questions are allowed</li>
                  <li>• <strong>Time Limit:</strong> No strict time limit, but games are tracked for statistics</li>
                  <li>• <strong>One Guess:</strong> You can submit only one final guess per game</li>
                </ul>
              </div>

              <div className="bg-green-50 border-l-4 border-green-400 p-4 rounded-r-lg">
                <h3 className="text-xl font-semibold text-green-800 mb-2">💡 Tips for Success</h3>
                <ul className="space-y-2 text-gray-700">
                  <li>• Start with broad categories (person, profession, era, etc.)</li>
                  <li>• Ask strategic questions to narrow down possibilities</li>
                  <li>• Use your questions wisely - you only get 21!</li>
                  <li>• You can make a guess anytime before reaching the question limit</li>
                </ul>
              </div>

              <div className="bg-purple-50 border-l-4 border-purple-400 p-4 rounded-r-lg">
                <h3 className="text-xl font-semibold text-purple-800 mb-2">🏆 Scoring</h3>
                <ul className="space-y-2 text-gray-700">
                  <li>• Your performance is tracked by questions asked and time taken</li>
                  <li>• The admin can see all player statistics and guesses</li>
                  <li>• Try to guess correctly with fewer questions for a better score!</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 flex space-x-4">
              <button
                onClick={() => setShowRules(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all"
              >
                ← Back to Setup
              </button>
              <button
                onClick={handleProceedToGame}
                disabled={isLoading}
                className="flex-1 btn-primary py-3 px-6 rounded-lg font-medium focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Starting Game...' : '🚀 Start Playing!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
