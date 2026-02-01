// Componente de Tabs
"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TabType } from "@/lib/types";

interface Tab {
  id: TabType;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  badge?: number;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export default function Tabs({ tabs, activeTab, onTabChange }: TabsProps) {
  return (
    <div className="border-b border-gray-200 bg-white shadow-sm">
      <nav className="flex space-x-2 px-6" aria-label="Tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => !tab.disabled && onTabChange(tab.id)}
            disabled={tab.disabled}
            className={cn(
              "relative px-6 py-4 text-sm font-medium transition-all duration-200",
              "border-b-2 flex items-center gap-2",
              "disabled:opacity-40 disabled:cursor-not-allowed",
              activeTab === tab.id
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300"
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-600">
                {tab.badge}
              </span>
            )}
            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-600 to-purple-600" />
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
