
import React, { useState, useEffect, useRef } from 'react';
import SelectionScreen from './components/SelectionScreen';
import ChatInterface from './components/ChatInterface';
import FeedbackScreen from './components/FeedbackScreen';
import { InterviewCoachService } from './services/geminiService';
import { InterviewConfig, ChatMessage, InterviewFeedback } from './types';

enum AppState {
  SETUP,
  INTERVIEWING,
  FETCHING_FEEDBACK,
  FEEDBACK
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.SETUP);
  const [config, setConfig] = useState<InterviewConfig | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [questionCount, setQuestionCount] = useState(1);
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  
  const coachServiceRef = useRef<InterviewCoachService | null>(null);

  const handleStartInterview = async (selectedConfig: InterviewConfig) => {
    setConfig(selectedConfig);
    setState(AppState.INTERVIEWING);
    setIsLoading(true);

    const service = new InterviewCoachService(selectedConfig);
    coachServiceRef.current = service;

    try {
      const initialQuestion = await service.startInterview();
      setMessages([{ role: 'model', text: initialQuestion }]);
    } catch (error) {
      console.error("Failed to start interview:", error);
      // Fallback
      setMessages([{ role: 'model', text: "I apologize, but I encountered an error starting the session. Please refresh and try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (userText: string) => {
    if (!coachServiceRef.current) return;

    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setIsLoading(true);

    try {
      const { text, isComplete } = await coachServiceRef.current.sendResponse(userText);
      setMessages(prev => [...prev, { role: 'model', text }]);
      setQuestionCount(prev => prev + 1);

      if (isComplete) {
        handleFinalizeInterview();
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      setMessages(prev => [...prev, { role: 'model', text: "I encountered an error processing your response. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinalizeInterview = async () => {
    // Small delay to let the user read the final "thank you" or completion text
    setTimeout(async () => {
      setState(AppState.FETCHING_FEEDBACK);
      try {
        const generatedFeedback = await coachServiceRef.current?.getFeedback();
        if (generatedFeedback) {
          setFeedback(generatedFeedback);
          setState(AppState.FEEDBACK);
        } else {
          throw new Error("Feedback generation failed");
        }
      } catch (error) {
        console.error("Failed to get feedback:", error);
        setState(AppState.SETUP); // Or handle error state
      }
    }, 2000);
  };

  const handleRestart = () => {
    setState(AppState.SETUP);
    setConfig(null);
    setMessages([]);
    setQuestionCount(1);
    setFeedback(null);
    coachServiceRef.current = null;
  };

  return (
    <div className="min-h-screen">
      <header className="py-6 px-8 flex justify-between items-center border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-lg">E</div>
          <span className="font-semibold text-lg tracking-tight">ELITE COACH</span>
        </div>
        {state === AppState.INTERVIEWING && (
          <div className="hidden md:flex items-center space-x-6">
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em]">Current Session</span>
              <span className="text-sm text-slate-300 font-medium">{config?.role}</span>
            </div>
          </div>
        )}
      </header>

      <main className="container mx-auto px-4 py-8">
        {state === AppState.SETUP && (
          <SelectionScreen onStart={handleStartInterview} />
        )}

        {state === AppState.INTERVIEWING && (
          <ChatInterface 
            messages={messages} 
            onSend={handleSendMessage} 
            isLoading={isLoading} 
            questionNumber={questionCount}
          />
        )}

        {state === AppState.FETCHING_FEEDBACK && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 border-4 border-slate-800 rounded-full" />
              <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin" />
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-light text-slate-200">Analyzing Performance</h2>
              <p className="text-slate-500 mt-2">Compiling comprehensive technical and behavioral feedback...</p>
            </div>
          </div>
        )}

        {state === AppState.FEEDBACK && feedback && (
          <FeedbackScreen feedback={feedback} onRestart={handleRestart} />
        )}
      </main>
    </div>
  );
};

export default App;
