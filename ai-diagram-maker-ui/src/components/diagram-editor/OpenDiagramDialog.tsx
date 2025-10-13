"use client";

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, FolderOpen, Clock, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { getRecentDiagramsAction, searchDiagramsAction } from '@/app/actions/dashboard-actions';
import type { Diagram } from '@/types/dashboard';
import { formatDistanceToNow } from 'date-fns';

interface OpenDiagramDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OpenDiagramDialog({ open, onOpenChange }: OpenDiagramDialogProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [recentDiagrams, setRecentDiagrams] = useState<Diagram[]>([]);
  const [searchResults, setSearchResults] = useState<Diagram[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load recent diagrams when dialog opens
  useEffect(() => {
    if (open) {
      loadRecentDiagrams();
      setSearchTerm('');
      setSearchResults([]);
    }
  }, [open]);

  const loadRecentDiagrams = async () => {
    setIsLoading(true);
    try {
      const diagrams = await getRecentDiagramsAction(10);
      setRecentDiagrams(diagrams);
    } catch (error) {
      console.error('Failed to load recent diagrams:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Debounced search
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeoutId = setTimeout(async () => {
      try {
        const results = await searchDiagramsAction(searchTerm);
        setSearchResults(results);
      } catch (error) {
        console.error('Search failed:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const handleDiagramClick = useCallback((diagramId: string) => {
    onOpenChange(false);
    router.push(`/diagram/${diagramId}`);
  }, [router, onOpenChange]);

  const displayDiagrams = searchTerm.trim() ? searchResults : recentDiagrams;
  const showEmpty = !isLoading && !isSearching && displayDiagrams.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5 text-primary" />
            Open Diagram
          </DialogTitle>
          <DialogDescription>
            {searchTerm.trim() ? 'Search results' : 'Recently updated diagrams'}
          </DialogDescription>
        </DialogHeader>

        {/* Search Input */}
        <div className="px-6 py-3 border-b border-border bg-muted/30">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search diagrams by title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 bg-background"
              autoFocus
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
            )}
          </div>
        </div>

        {/* Diagrams List */}
        <div className="flex-1 overflow-y-auto min-h-[300px] max-h-[400px]">
          {isLoading ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : showEmpty ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground px-6">
              <FolderOpen className="h-12 w-12 mb-3 opacity-50" />
              <p className="text-sm font-medium">
                {searchTerm.trim() ? 'No diagrams found' : 'No recent diagrams'}
              </p>
              <p className="text-xs mt-1">
                {searchTerm.trim() ? 'Try a different search term' : 'Create your first diagram to get started'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {displayDiagrams.map((diagram) => (
                <button
                  key={diagram.id}
                  onClick={() => handleDiagramClick(diagram.id)}
                  className="w-full px-6 py-3 text-left hover:bg-accent/50 transition-colors focus:outline-none focus:bg-accent/50 group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-foreground group-hover:text-primary transition-colors truncate">
                        {diagram.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                        {diagram.workspace && (
                          <span className="flex items-center gap-1">
                            <FolderOpen className="h-3 w-3" />
                            {diagram.workspace.name}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(diagram.updatedAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-muted/30">
          <p className="text-xs text-muted-foreground text-center">
            {displayDiagrams.length > 0 && (
              <>Showing {displayDiagrams.length} diagram{displayDiagrams.length !== 1 ? 's' : ''}</>
            )}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
