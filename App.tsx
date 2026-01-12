
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  AgentRole, 
  AgentStatus, 
  AgentLog, 
  TaskPlan, 
  CodeOutput, 
  CollaborationState 
} from './types';
import { 
  generatePlan, 
  generateCode, 
  runTest, 
  reviewOutput 
} from './services/geminiService';
import AgentCard from './components/AgentCard';
import WorkflowVisualizer from './components/WorkflowVisualizer';

const App: React.FC = () => {
  const [state, setState] = useState<CollaborationState>({
    task: '',
    isRunning: false,
    currentStep: -1,
    plan: null,
    logs: [],
    codeOutputs: []
  });

  const [agentStatuses, setAgentStatuses] = useState<Record<AgentRole, AgentStatus>>({
    [AgentRole.PLANNER]: { role: AgentRole.PLANNER, status: 'idle', message: '' },
    [AgentRole.CODER]: { role: AgentRole.CODER, status: 'idle', message: '' },
    [AgentRole.TESTER]: { role: AgentRole.TESTER, status: 'idle', message: '' },
    [AgentRole.REVIEWER]: { role: AgentRole.REVIEWER, status: 'idle', message: '' }
  });

  const [activeWorkflowRole, setActiveWorkflowRole] = useState<AgentRole | null>(null);

  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.logs]);

  const addLog = useCallback((role: AgentRole, type: 'thought' | 'action' | 'result', content: string) => {
    const newLog: AgentLog = {
      id: Math.random().toString(36).substr(2, 9),
      role,
      timestamp: new Date(),
      type,
      content
    };
    setState(prev => ({ ...prev, logs: [...prev.logs, newLog] }));
  }, []);

  const updateAgent = useCallback((role: AgentRole, status: 'idle' | 'working' | 'completed' | 'error', message: string) => {
    setAgentStatuses(prev => ({
      ...prev,
      [role]: { ...prev[role], status, message }
    }));
    if (status === 'working') {
      setActiveWorkflowRole(role);
    }
  }, []);

  const runCollaboration = async () => {
    if (!state.task.trim()) return;

    setState(prev => ({ 
      ...prev, 
      isRunning: true, 
      logs: [], 
      codeOutputs: [], 
      plan: null,
      currentStep: 0 
    }));

    try {
      // 1. PLANNING PHASE
      updateAgent(AgentRole.PLANNER, 'working', 'Creating technical roadmap...');
      addLog(AgentRole.PLANNER, 'thought', `Analyzing task: "${state.task}"`);
      const plan = await generatePlan(state.task);
      setState(prev => ({ ...prev, plan }));
      addLog(AgentRole.PLANNER, 'result', `Plan generated with ${plan.steps.length} steps.`);
      updateAgent(AgentRole.PLANNER, 'completed', 'Plan finalized.');

      // 2. CODING & TESTING PHASE (Loop through steps)
      let accumulatedContext = `Task: ${state.task}\n\nPlan:\n${plan.steps.map(s => `- ${s.description}`).join('\n')}`;
      
      for (const step of plan.steps) {
        setState(prev => ({ ...prev, currentStep: step.id }));
        
        // Coder at work
        updateAgent(AgentRole.CODER, 'working', `Implementing: ${step.description}`);
        addLog(AgentRole.CODER, 'thought', `Thinking about implementation for: ${step.description}`);
        const codeFiles = await generateCode(step.description, accumulatedContext);
        setState(prev => ({ ...prev, codeOutputs: [...prev.codeOutputs, ...codeFiles] }));
        addLog(AgentRole.CODER, 'result', `Generated ${codeFiles.length} files.`);
        updateAgent(AgentRole.CODER, 'completed', `Completed step ${step.id}`);

        // Tester at work
        updateAgent(AgentRole.TESTER, 'working', 'Reviewing code quality...');
        const codeStr = codeFiles.map(f => `// ${f.filename}\n${f.code}`).join('\n\n');
        const testResults = await runTest(codeStr);
        addLog(AgentRole.TESTER, 'action', `Analysis result: ${testResults.substring(0, 150)}...`);
        updateAgent(AgentRole.TESTER, 'completed', 'Validation successful.');

        accumulatedContext += `\n\nCompleted Step ${step.id}: ${step.description}\nCode:\n${codeStr}`;
      }

      // 3. FINAL REVIEW
      updateAgent(AgentRole.REVIEWER, 'working', 'Performing final technical audit...');
      const finalReview = await reviewOutput(accumulatedContext);
      addLog(AgentRole.REVIEWER, 'result', `Review Summary: ${finalReview}`);
      updateAgent(AgentRole.REVIEWER, 'completed', 'Project approved.');
      setActiveWorkflowRole(null);

    } catch (error) {
      console.error(error);
      const errorMsg = error instanceof Error ? error.message : 'An unknown error occurred';
      addLog(AgentRole.PLANNER, 'thought', `Error: ${errorMsg}`);
      setActiveWorkflowRole(null);
    } finally {
      setState(prev => ({ ...prev, isRunning: false, currentStep: -1 }));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50 p-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">OmniAgent</h1>
              <p className="text-xs text-slate-400 font-medium">Multi-Agent AI Collaboration Workspace</p>
            </div>
          </div>

          <div className="flex-1 max-w-2xl flex gap-2">
            <input 
              type="text" 
              placeholder="Enter a task (e.g., Build a weather dashboard using React)..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-200"
              value={state.task}
              onChange={(e) => setState(prev => ({ ...prev, task: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && runCollaboration()}
              disabled={state.isRunning}
            />
            <button 
              onClick={runCollaboration}
              disabled={state.isRunning || !state.task}
              className={`px-6 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2 ${
                state.isRunning 
                ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 active:scale-95'
              }`}
            >
              {state.isRunning ? (
                <>
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Executing
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Initialize
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Agents & Workflow */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 overflow-hidden shadow-sm">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
              Live Agents
            </h2>
            <div className="grid grid-cols-1 gap-3">
              {(Object.keys(agentStatuses) as AgentRole[]).map(role => (
                <AgentCard key={role} status={agentStatuses[role]} />
              ))}
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 shadow-sm">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Collaboration Flow</h2>
            <WorkflowVisualizer activeRole={activeWorkflowRole} />
          </div>

          {state.plan && (
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 shadow-sm">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Task Roadmap</h2>
              <div className="space-y-3">
                {state.plan.steps.map(step => (
                  <div key={step.id} className="flex items-start gap-3">
                    <div className={`mt-1 w-4 h-4 rounded flex-shrink-0 flex items-center justify-center text-[10px] font-bold ${
                      state.currentStep === step.id 
                        ? 'bg-indigo-500 text-white animate-pulse' 
                        : state.currentStep > step.id 
                          ? 'bg-emerald-500 text-white' 
                          : 'bg-slate-800 text-slate-500'
                    }`}>
                      {state.currentStep > step.id ? '✓' : step.id}
                    </div>
                    <p className={`text-xs leading-relaxed ${
                      state.currentStep === step.id ? 'text-indigo-400 font-bold' : 'text-slate-400'
                    }`}>
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Middle Column: Logs & Code */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Logs Panel */}
          <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-inner min-h-[400px]">
            <div className="border-b border-slate-800 p-4 flex items-center justify-between bg-slate-900/80">
              <h2 className="text-sm font-bold text-slate-300 uppercase tracking-widest">Thought Stream</h2>
              <div className="text-[10px] text-slate-500 bg-slate-800 px-2 py-1 rounded">
                {state.logs.length} messages
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono text-sm custom-scrollbar">
              {state.logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-2 opacity-50">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <p>Agent workspace idle. Start a task to see the collaboration.</p>
                </div>
              ) : (
                state.logs.map((log) => (
                  <div key={log.id} className="flex gap-3 group animate-in slide-in-from-bottom-2 duration-300">
                    <div className="flex-shrink-0 w-16 text-[10px] text-slate-500 pt-1 font-sans">
                      {log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          log.role === AgentRole.PLANNER ? 'bg-indigo-500/20 text-indigo-400' :
                          log.role === AgentRole.CODER ? 'bg-cyan-500/20 text-cyan-400' :
                          log.role === AgentRole.TESTER ? 'bg-emerald-500/20 text-emerald-400' :
                          'bg-amber-500/20 text-amber-400'
                        }`}>
                          {log.role}
                        </span>
                        <span className="text-[10px] text-slate-600 font-sans uppercase">[{log.type}]</span>
                      </div>
                      <div className={`p-3 rounded-lg border ${
                        log.type === 'thought' ? 'bg-slate-800/30 border-slate-800 text-slate-400 italic' :
                        log.type === 'action' ? 'bg-slate-800/80 border-slate-700 text-slate-200' :
                        'bg-indigo-500/5 border-indigo-500/20 text-indigo-100'
                      }`}>
                        {log.content}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={logEndRef} />
            </div>
          </div>

          {/* Output Panel */}
          {state.codeOutputs.length > 0 && (
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-inner">
               <div className="border-b border-slate-800 p-4 flex items-center justify-between bg-slate-900/80">
                <h2 className="text-sm font-bold text-slate-300 uppercase tracking-widest">Artifact Repository</h2>
                <div className="flex gap-2">
                   {state.codeOutputs.map((file, i) => (
                     <div key={i} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-[10px] text-slate-300">
                       {file.filename}
                     </div>
                   ))}
                </div>
              </div>
              <div className="p-4 overflow-x-auto">
                <div className="space-y-6">
                  {state.codeOutputs.map((file, idx) => (
                    <div key={idx} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-cyan-400">{file.filename}</span>
                        <span className="text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded">{file.language}</span>
                      </div>
                      <pre className="p-4 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-300 overflow-x-auto whitespace-pre-wrap">
                        <code>{file.code}</code>
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 border-t border-slate-900 bg-slate-950 text-center">
        <p className="text-[10px] text-slate-600 uppercase tracking-widest font-bold">
          Powered by Gemini 3 Pro & OmniAgent Framework &bull; Built with React + Tailwind
        </p>
      </footer>
    </div>
  );
};

export default App;
