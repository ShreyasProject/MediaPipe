import React, { useState, useEffect } from 'react';
import InterviewSetup from './components/InterviewSetup';
import VideoAnalysis from './components/VideoAnalysis';
import Dashboard from './components/Dashboard';
import { createSession } from './utils/apiClient';
import { initSocket } from './utils/socketClient';
import './App.css';

function App() {
  const [currentView, setCurrentView] = useState('setup'); // setup, interview, dashboard
  const [session, setSession] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // Initialize socket connection
    const socketInstance = initSocket();
    setSocket(socketInstance);

    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
      }
    };
  }, []);

  const handleSessionCreate = async (sessionData) => {
    try {
      const response = await createSession(sessionData);
      setSession(response.data);
      
      if (socket) {
        socket.emit('join-session', response.data.sessionId);
      }
      
      setCurrentView('interview');
    } catch (error) {
      console.error('Error creating session:', error);
      alert('Failed to create session');
    }
  };

  const handleEndInterview = () => {
    setCurrentView('dashboard');
  };

  return (
    <div className="app">
      {currentView === 'setup' && (
        <InterviewSetup onSessionCreate={handleSessionCreate} />
      )}
      
      {currentView === 'interview' && session && (
        <VideoAnalysis 
          session={session}
          socket={socket}
          onEndInterview={handleEndInterview}
        />
      )}
      
      {currentView === 'dashboard' && session && (
        <Dashboard 
          session={session}
          onBackToSetup={() => {
            setCurrentView('setup');
            setSession(null);
          }}
        />
      )}
    </div>
  );
}

export default App;
