
import React from 'react';
import { AgentRole, AgentStatus } from '../types';

interface AgentCardProps {
  status: AgentStatus;
}

const roleColors = {
  [AgentRole.PLANNER]: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
  [AgentRole.CODER]: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  [AgentRole.TESTER]: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  [AgentRole.REVIEWER]: 'text-amber-400 border-amber-500/30 bg-amber-500/10'
};

const AgentCard: React.FC<AgentCardProps> = ({ status }) => {
  const isWorking = status.status === 'working';

  return (
    <div className={`p-4 border rounded-xl transition-all duration-300 ${roleColors[status.role]} ${isWorking ? 'ring-2 ring-opacity-50 ring-current scale-105' : 'opacity-80'}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-bold tracking-wider text-xs uppercase">{status.role}</h3>
        <div className="flex space-x-1">
          {isWorking && (
            <div className="flex space-x-1">
              <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          )}
        </div>
      </div>
      <p className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">
        {status.status === 'idle' ? 'Waiting for assignment...' : status.message}
      </p>
      <div className="mt-2 text-[10px] uppercase font-semibold opacity-60">
        Status: {status.status}
      </div>
    </div>
  );
};

export default AgentCard;
