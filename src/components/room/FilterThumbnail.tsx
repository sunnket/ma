import React from 'react';

interface FilterThumbnailProps {
    name: string;
    label: string;
    isActive: boolean;
    onClick: () => void;
}

export const FilterThumbnail: React.FC<FilterThumbnailProps> = ({ name, label, isActive, onClick }) => {
    return (
        <button
            onClick={onClick}
            className={`flex flex-col items-center gap-2 transition-all duration-300 ${isActive ? 'scale-110' : 'hover:scale-105 opacity-80 hover:opacity-100'
                }`}
        >
            <div
                className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-xs shadow-lg transition-all ${isActive
                        ? 'bg-gradient-to-br from-indigo-500 to-fuchsia-500 ring-2 ring-white text-white shadow-[#8b5cf6_0_0_15px]'
                        : 'bg-slate-800 border border-slate-700 text-slate-300'
                    }`}
            >
                {name}
            </div>
            <span
                className={`text-[10px] font-bold tracking-wider uppercase transition-colors ${isActive ? 'text-indigo-400' : 'text-slate-500'
                    }`}
            >
                {label}
            </span>
        </button>
    );
};
