import React from 'react';

interface FilterTrayProps {
    filters: Array<{ id: string; name: string }>;
    activeFilterId: string;
    isOpen: boolean;
    onSelect: (id: string) => void;
    onClose: () => void;
}

export const FilterTray: React.FC<FilterTrayProps> = ({ filters, activeFilterId, isOpen, onSelect, onClose }) => {
    if (!isOpen) return null;

    return (
        <>
            <div className="absolute inset-0 z-20" onClick={onClose} />
            <div className="absolute bottom-16 left-4 right-4 z-30 flex items-center gap-4 overflow-x-auto py-4 px-6 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 shadow-2xl transition-all duration-500 ease-out">
                {filters.map((filter) => {
                    const isActive = filter.id === activeFilterId;
                    return (
                        <button
                            key={filter.id}
                            onClick={() => onSelect(filter.id)}
                            className={`flex flex-col items-center gap-2 transition-all duration-300 ${isActive ? 'scale-110' : 'hover:scale-105 opacity-80 hover:opacity-100'
                                }`}
                        >
                            <div
                                className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-[10px] text-center shadow-lg transition-all ${isActive
                                        ? 'bg-gradient-to-br from-indigo-500 to-fuchsia-500 ring-2 ring-white text-white shadow-[0_0_15px_rgba(139,92,246,0.6)]'
                                        : 'bg-slate-800 border border-slate-700 text-slate-300'
                                    }`}
                            >
                                {filter.name}
                            </div>
                        </button>
                    );
                })}
            </div>
        </>
    );
};
