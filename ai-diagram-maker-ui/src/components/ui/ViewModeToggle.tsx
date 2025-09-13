"use client";

import { type ViewMode } from '@/lib/diagram-types';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export const ViewModeToggle = ({ viewMode, onViewModeChange }: ViewModeToggleProps) => {
  return (
    <div className="flex items-center space-x-1 bg-white rounded-lg p-1 border border-gray-200">
      <button
        onClick={() => onViewModeChange("chat")}
        className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
          viewMode === "chat"
            ? "bg-blue-100 text-blue-700"
            : "text-gray-600 hover:bg-gray-50"
        }`}
      >
        Chat
      </button>
      <button
        onClick={() => onViewModeChange("code")}
        className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
          viewMode === "code"
            ? "bg-blue-100 text-blue-700"
            : "text-gray-600 hover:bg-gray-50"
        }`}
      >
        Code
      </button>
    </div>
  );
};
