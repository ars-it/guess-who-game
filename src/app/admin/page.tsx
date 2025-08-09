'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { buildApiUrl, buildSSEUrl, apiRequest } from '@/lib/config';

interface Player {
  name: string;
  session_id: string;
  questionsAsked: number;
  lastQuestion: string | null;
  guess: string | null;
  timestamp: string;
  gameCompletedAt?: string;
  timeTaken?: number;
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [targetPerson, setTargetPerson] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [currentTarget, setCurrentTarget] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Check if admin is already authenticated
    const adminAuth = localStorage.getItem('adminAuthenticated');
    if (adminAuth === 'true') {
      setIsAuthenticated(true);
      fetchPlayers();
      fetchCurrentTarget();
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      // Use Server-Sent Events for real-time updates
      const eventSource = new EventSource(buildSSEUrl('/api/admin/events'));
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'players_update') {
            // Transform the data to match our interface
            const transformedPlayers = data.players.map((player: any) => ({
              name: player.name,
              session_id: player.sessionId,
              questionsAsked: player.questions.length,
              lastQuestion: player.questions[0]?.text || null,
              guess: player.guesses[0]?.guessText || null,
              timestamp: player.createdAt,
              gameCompletedAt: player.gameCompletedAt,
              timeTaken: player.gameCompletedAt ? 
                Math.round((new Date(player.gameCompletedAt).getTime() - new Date(player.createdAt).getTime()) / 1000 / 60) : undefined
            }));
            
            setPlayers(transformedPlayers);
            
            // Update target if available
            if (data.target) {
              setCurrentTarget(data.target);
            }
          } else if (data.type === 'connected') {
            console.log('Admin events connected');
          } else if (data.type === 'error') {
            console.error('Admin events error:', data.message);
          }
        } catch (error) {
          console.error('Error parsing SSE data:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        // Fallback to polling if SSE fails
        setTimeout(() => {
          if (eventSource.readyState === EventSource.CLOSED) {
            fetchPlayers();
          }
        }, 5000);
      };

      return () => {
        eventSource.close();
      };
    }
  }, [isAuthenticated]);

  const handleLogin = () => {
    // Hardcoded password for now. In production, this should be server-side validated
    const correctPassword = 'admin123';
    
    if (password === correctPassword) {
      localStorage.setItem('adminAuthenticated', 'true');
      setIsAuthenticated(true);
      fetchPlayers();
      fetchCurrentTarget();
    } else {
      setMessage('Incorrect password');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const fetchPlayers = async () => {
    try {
      const data = await apiRequest('/api/get-players');
      setPlayers(data.players);
    } catch (error) {
      console.error('Error fetching players:', error);
    }
  };

  const fetchCurrentTarget = async () => {
    try {
      const data = await apiRequest('/api/get-target');
      setCurrentTarget(data.target);
    } catch (error) {
      setCurrentTarget(null);
    }
  };

  const handleSetTarget = async () => {
    if (!targetPerson.trim()) {
      setMessage('Please enter a target person');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiRequest('/api/set-target', {
        method: 'POST',
        body: JSON.stringify({ target_person: targetPerson.trim() }),
      });

      setMessage(data.message);
      setCurrentTarget(data.target);
      setTargetPerson('');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Failed to set target');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetGame = async () => {
    if (!confirm('Are you sure you want to reset the game? This will clear all data.')) {
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiRequest('/api/reset-game', {
        method: 'POST',
      });

      setMessage(data.message);
      setCurrentTarget(null);
      setPlayers([]);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Failed to reset game');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminAuthenticated');
    setIsAuthenticated(false);
    setPassword('');
    setPlayers([]);
    setCurrentTarget(null);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen app-background flex items-center justify-center p-4">
        <div className="app-card rounded-2xl shadow-xl p-8 w-full max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-blue-600 mb-2">🔐 Admin Login</h1>
            <p className="text-gray-700">Access the Guess Who! admin panel</p>
          </div>
          
          <div className="space-y-6">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-gray-900 bg-white/90 backdrop-blur-sm"
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />
            </div>
            
            {message && (
              <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {message}
              </div>
            )}
            
            <button
              onClick={handleLogin}
              disabled={!password.trim()}
              className="w-full btn-primary py-3 px-6 rounded-lg font-medium focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Login
            </button>
            
            <div className="text-center text-sm text-gray-500">
              <p>Default password: <code className="bg-gray-100 px-2 py-1 rounded">admin123</code></p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen app-background p-4">
      {/* Header */}
      <div className="app-card-header shadow-sm border-b border-gray-200 px-4 py-3">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div>
            <h1 className="text-2xl font-bold text-white">🎯 Admin Panel</h1>
            <p className="text-sm text-blue-100">Game Management Dashboard</p>
          </div>
          <div className="flex items-center space-x-4">
            {currentTarget && (
              <div className="text-sm text-blue-100 bg-green-500/80 px-3 py-1 rounded-full">
                Target: <span className="font-semibold text-white">{currentTarget}</span>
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

      <div className="max-w-7xl mx-auto p-4 space-y-6">
        {/* Target Person Section */}
        <div className="onam-card rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">🎯 Set Target Person</h2>
          <div className="flex space-x-4">
            <input
              type="text"
              value={targetPerson}
              onChange={(e) => setTargetPerson(e.target.value)}
              placeholder="Enter target person name..."
              className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-gray-900 bg-white/90 backdrop-blur-sm"
              onKeyPress={(e) => e.key === 'Enter' && handleSetTarget()}
            />
            <button
              onClick={handleSetTarget}
              disabled={isLoading || !targetPerson.trim()}
              className="px-6 py-3 btn-primary rounded-lg font-medium focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Setting...' : '🎯 Set Target'}
            </button>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div className="bg-blue-50 border-2 border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
            {message}
          </div>
        )}

        {/* Players Table */}
        <div className="onam-card rounded-2xl shadow-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">👥 Players</h2>
            <button
              onClick={handleResetGame}
              disabled={isLoading}
              className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Resetting...' : '🔄 Reset Game'}
            </button>
          </div>
          
          {players.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No players have joined yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Player Name</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Questions Asked</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Time Taken</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Last Question</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Guess</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((player) => (
                    <tr key={player.session_id} className="border-b border-gray-100 hover:bg-gray-50/50">
                      <td className="py-3 px-4 font-medium text-gray-800">{player.name}</td>
                      <td className="py-3 px-4">
                        {player.gameCompletedAt ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm">
                            ✅ Completed
                          </span>
                        ) : (
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">
                            🎮 Playing
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        <span className={`font-semibold ${player.questionsAsked >= 21 ? 'text-red-600' : 'text-blue-600'}`}>
                          {player.questionsAsked}/21
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {player.timeTaken !== null ? (
                          <span className="font-semibold text-green-600">
                            {player.timeTaken} min
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600 max-w-xs truncate">
                        {player.lastQuestion || 'No questions yet'}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {player.guess ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm">
                            {player.guess}
                          </span>
                        ) : (
                          <span className="text-gray-400">No guess yet</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-sm">
                        {new Date(player.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
