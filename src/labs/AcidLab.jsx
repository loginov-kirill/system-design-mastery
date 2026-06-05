import React, { useState } from 'react';
import { Database, Lock, User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AcidLab() {
  const [step, setStep] = useState(0);
  const [isolationLevel, setIsolationLevel] = useState('READ_COMMITTED');

  const scenarios = {
    READ_COMMITTED: [
      { id: 0, t1: 'BEGIN', t2: '', db: { bal: 100 }, msg: 'Tx 1 starts.' },
      { id: 1, t1: 'UPDATE bal = 150', t2: 'BEGIN', db: { bal: 100 }, lock: true, msg: 'Tx 1 updates balance (uncommitted). Row is locked.' },
      { id: 2, t1: '...', t2: 'SELECT bal', db: { bal: 100 }, lock: true, msg: 'Tx 2 tries to read. Blocked by Tx 1 lock. Reads old value (100).' },
      { id: 3, t1: 'COMMIT', t2: '...', db: { bal: 150 }, lock: false, msg: 'Tx 1 commits. Lock released.' },
      { id: 4, t1: '', t2: 'SELECT bal', db: { bal: 150 }, lock: false, msg: 'Tx 2 reads again. Sees new value (150). Non-repeatable read!' },
    ],
    SERIALIZABLE: [
      { id: 0, t1: 'BEGIN', t2: '', db: { bal: 100 }, msg: 'Tx 1 starts.' },
      { id: 1, t1: 'SELECT bal', t2: 'BEGIN', db: { bal: 100 }, lock: true, lockType: 'shared', msg: 'Tx 1 reads. Acquires shared lock.' },
      { id: 2, t1: '...', t2: 'UPDATE bal=150', db: { bal: 100 }, lock: true, lockType: 'shared', blocked: 't2', msg: 'Tx 2 tries to update. Blocked by Tx 1 shared lock!' },
      { id: 3, t1: 'COMMIT', t2: '(Waiting)', db: { bal: 100 }, lock: false, msg: 'Tx 1 commits. Releases lock.' },
      { id: 4, t1: '', t2: 'UPDATE bal=150', db: { bal: 100 }, lock: true, lockType: 'exclusive', msg: 'Tx 2 unblocked. Acquires exclusive lock and updates.' },
      { id: 5, t1: '', t2: 'COMMIT', db: { bal: 150 }, lock: false, msg: 'Tx 2 commits.' },
    ]
  };

  const currentScenario = scenarios[isolationLevel];
  const currentData = currentScenario[step];

  return (
    <div className="h-full w-full bg-[#050510] text-white p-8 overflow-y-auto">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2 text-cyan-400">ACID Transactions & Isolation</h1>
        <p className="text-slate-400 mb-8">Understand how databases handle concurrent operations.</p>

        <div className="mb-6 flex gap-4">
            <button 
                onClick={() => { setIsolationLevel('READ_COMMITTED'); setStep(0); }}
                className={`px-4 py-2 rounded font-bold ${isolationLevel === 'READ_COMMITTED' ? 'bg-cyan-600' : 'bg-slate-800'}`}
            >
                Read Committed
            </button>
            <button 
                onClick={() => { setIsolationLevel('SERIALIZABLE'); setStep(0); }}
                className={`px-4 py-2 rounded font-bold ${isolationLevel === 'SERIALIZABLE' ? 'bg-cyan-600' : 'bg-slate-800'}`}
            >
                Serializable
            </button>
        </div>

        <div className="grid grid-cols-3 gap-6 mb-8">
            {/* Transaction 1 */}
            <div className="bg-slate-900 border-2 border-purple-500/50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-4 text-purple-400 font-bold border-b border-slate-800 pb-2">
                    <User size={18}/> Transaction 1
                </div>
                <div className="font-mono text-sm h-16 text-purple-200">
                    {currentData.t1}
                </div>
            </div>

            {/* Database */}
            <div className="bg-slate-900 border-2 border-emerald-500/50 rounded-lg p-4 relative">
                <div className="flex items-center justify-center gap-2 mb-4 text-emerald-400 font-bold border-b border-slate-800 pb-2">
                    <Database size={18}/> Database row_id=1
                </div>
                <div className="flex flex-col items-center justify-center h-16">
                    <span className="font-mono text-2xl text-emerald-200">bal: {currentData.db.bal}</span>
                </div>
                {currentData.lock && (
                    <motion.div 
                        initial={{ scale: 0 }} animate={{ scale: 1 }}
                        className={`absolute top-14 right-4 ${currentData.lockType === 'shared' ? 'text-blue-400' : 'text-rose-500'}`}
                    >
                        <Lock size={24} />
                    </motion.div>
                )}
            </div>

            {/* Transaction 2 */}
            <div className="bg-slate-900 border-2 border-orange-500/50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-4 text-orange-400 font-bold border-b border-slate-800 pb-2">
                    <User size={18}/> Transaction 2
                </div>
                <div className={`font-mono text-sm h-16 ${currentData.blocked === 't2' ? 'text-rose-400' : 'text-orange-200'}`}>
                    {currentData.t2}
                </div>
            </div>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 text-center">
            <p className="text-lg text-cyan-300 font-mono mb-6 min-h-[60px]">{currentData.msg}</p>
            
            <div className="flex justify-center gap-4">
                <button 
                    onClick={() => setStep(Math.max(0, step - 1))}
                    disabled={step === 0}
                    className="px-6 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 rounded"
                >
                    Previous
                </button>
                <div className="px-4 py-2 text-slate-400">
                    Step {step + 1} / {currentScenario.length}
                </div>
                <button 
                    onClick={() => setStep(Math.min(currentScenario.length - 1, step + 1))}
                    disabled={step === currentScenario.length - 1}
                    className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded text-white font-bold"
                >
                    Next Step
                </button>
            </div>
        </div>
      </div>
    </div>
  );
}