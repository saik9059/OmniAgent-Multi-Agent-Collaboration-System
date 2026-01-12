
import React from 'react';
import { AgentRole } from '../types';

interface WorkflowVisualizerProps {
  activeRole: AgentRole | null;
}

const WorkflowVisualizer: React.FC<WorkflowVisualizerProps> = ({ activeRole }) => {
  const roles = [AgentRole.PLANNER, AgentRole.CODER, AgentRole.TESTER, AgentRole.REVIEWER];
  
  return (
    <div className="relative w-full py-8 px-4 flex justify-between items-center overflow-hidden">
      <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-800 -translate-y-1/2 z-0"></div>
      
      {roles.map((role, idx) => {
        const isActive = activeRole === role;
        return (
          <div key={role} className="relative z-10 flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
              isActive ? 'bg-indigo-500 scale-125 shadow-[0_0_20px_rgba(99,102,241,0.5)]' : 'bg-slate-700'
            }`}>
              <span className="text-white font-bold text-xs">{idx + 1}</span>
            </div>
            <span className={`mt-2 text-[10px] font-bold uppercase transition-colors duration-300 ${
              isActive ? 'text-indigo-400' : 'text-slate-500'
            }`}>
              {role}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default WorkflowVisualizer;
