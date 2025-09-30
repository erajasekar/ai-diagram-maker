import { useState, useCallback, useEffect, useRef } from 'react';
import { getDiagramRevisionsAction, saveDiagramRevisionOnlyAction } from '@/app/actions/diagram-actions';
import { DiagramRevision } from '@prisma/client';
import { compileD2ClientSide } from '@/lib/d2-client-compiler';

interface UseRevisionViewerProps {
  diagramId: string | null;
  currentWorkspaceId: string;
  onRevisionCompiled?: (svg: string, d2Code: string) => void;
  onRevertComplete?: (d2Code: string) => void;
}

export const useRevisionViewer = ({
  diagramId,
  currentWorkspaceId,
  onRevisionCompiled,
  onRevertComplete
}: UseRevisionViewerProps) => {
  const [revisions, setRevisions] = useState<DiagramRevision[]>([]);
  const [currentViewingVersion, setCurrentViewingVersion] = useState<number | null>(null);
  const [isLoadingRevisions, setIsLoadingRevisions] = useState(false);
  const [isReverting, setIsReverting] = useState(false);
  const [revisionSvg, setRevisionSvg] = useState<string>('');
  const [isCompilingRevision, setIsCompilingRevision] = useState(false);
  
  // Track the latest revision version
  const latestVersion = revisions.length > 0 ? revisions[0].version : 0;
  const isViewingLatest = currentViewingVersion === null || currentViewingVersion === latestVersion;
  
  // Ref to track the current compilation
  const compilationAbortController = useRef<AbortController | null>(null);

  // Load revisions when diagram ID changes
  useEffect(() => {
    if (!diagramId || diagramId === 'new') {
      setRevisions([]);
      setCurrentViewingVersion(null);
      setRevisionSvg('');
      return;
    }

    const loadRevisions = async () => {
      setIsLoadingRevisions(true);
      try {
        console.log('RAJA: Loading initial revisions for diagram:', diagramId);
        const result = await getDiagramRevisionsAction(diagramId);
        if (result.success && result.data) {
          console.log('RAJA: Initial revisions loaded:', {
            diagramId,
            revisionCount: result.data.length,
            revisions: result.data.map(r => ({ version: r.version, id: r.id }))
          });
          setRevisions(result.data);
          // Reset to latest version when revisions load
          setCurrentViewingVersion(null);
        } else {
          console.log('RAJA: Failed to load initial revisions:', result.error);
        }
      } catch (error) {
        console.error('RAJA: Error loading initial revisions:', error);
      } finally {
        setIsLoadingRevisions(false);
      }
    };

    loadRevisions();
  }, [diagramId]);

  // Compile D2 code when viewing a specific revision
  const compileRevisionD2Code = useCallback(async (d2Code: string) => {
    // Cancel any ongoing compilation
    if (compilationAbortController.current) {
      compilationAbortController.current.abort();
    }

    const controller = new AbortController();
    compilationAbortController.current = controller;

    setIsCompilingRevision(true);
    try {
      const result = await compileD2ClientSide(d2Code, false);
      
      // Check if compilation was cancelled
      if (controller.signal.aborted) {
        return;
      }

      if (result.svg) {
        setRevisionSvg(result.svg);
        onRevisionCompiled?.(result.svg, d2Code);
      } else if (result.error) {
        console.error('Error compiling revision D2 code:', result.error);
        setRevisionSvg('');
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error('Error compiling revision:', error);
        setRevisionSvg('');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsCompilingRevision(false);
        compilationAbortController.current = null;
      }
    }
  }, [onRevisionCompiled]);

  // Navigate to previous revision
  const goToPreviousRevision = useCallback(() => {
    if (revisions.length === 0) return;

    const currentVersion = currentViewingVersion ?? latestVersion;
    const currentIndex = revisions.findIndex(r => r.version === currentVersion);
    
    if (currentIndex < revisions.length - 1) {
      const previousRevision = revisions[currentIndex + 1];
      setCurrentViewingVersion(previousRevision.version);
      compileRevisionD2Code(previousRevision.diagramCode);
    }
  }, [revisions, currentViewingVersion, latestVersion, compileRevisionD2Code]);

  // Navigate to next revision
  const goToNextRevision = useCallback(() => {
    if (revisions.length === 0) return;

    const currentVersion = currentViewingVersion ?? latestVersion;
    const currentIndex = revisions.findIndex(r => r.version === currentVersion);
    
    if (currentIndex > 0) {
      const nextRevision = revisions[currentIndex - 1];
      setCurrentViewingVersion(nextRevision.version);
      compileRevisionD2Code(nextRevision.diagramCode);
    } else if (currentIndex === 0) {
      // Go back to latest (live) version
      setCurrentViewingVersion(null);
      setRevisionSvg('');
    }
  }, [revisions, currentViewingVersion, latestVersion, compileRevisionD2Code]);

  // Revert to the currently viewed revision
  const revertToRevision = useCallback(async () => {
    if (!diagramId || !currentViewingVersion || !currentWorkspaceId) {
      console.error('Cannot revert: missing diagram ID, version, or workspace ID');
      return;
    }

    const revision = revisions.find(r => r.version === currentViewingVersion);
    if (!revision) {
      console.error('Cannot find revision to revert to');
      return;
    }

    setIsReverting(true);
    try {
      // Save the old code as a new revision
      const result = await saveDiagramRevisionOnlyAction({
        diagramId,
        d2Code: revision.diagramCode,
        changeComment: `Reverted to version ${currentViewingVersion}`,
        workspaceId: currentWorkspaceId
      });

      if (result.success && result.data) {
        // Reload revisions to get the new one
        const revisionsResult = await getDiagramRevisionsAction(diagramId);
        if (revisionsResult.success && revisionsResult.data) {
          setRevisions(revisionsResult.data);
        }

        // Reset to latest version (the newly created one)
        setCurrentViewingVersion(null);
        setRevisionSvg('');

        // Notify parent that revert is complete
        onRevertComplete?.(revision.diagramCode);
      } else {
        console.error('Error reverting to revision:', result.error);
      }
    } catch (error) {
      console.error('Error reverting to revision:', error);
    } finally {
      setIsReverting(false);
    }
  }, [diagramId, currentViewingVersion, currentWorkspaceId, revisions, onRevertComplete]);

  // Get the current revision being viewed
  const getCurrentRevision = useCallback(() => {
    if (!currentViewingVersion || revisions.length === 0) {
      return null;
    }
    return revisions.find(r => r.version === currentViewingVersion) || null;
  }, [currentViewingVersion, revisions]);

  // Reset to latest version (called when user makes changes via chat)
  const resetToLatest = useCallback(() => {
    setCurrentViewingVersion(null);
    setRevisionSvg('');
  }, []);

  // Refresh revisions (e.g., after a new revision is created)
  const refreshRevisions = useCallback(async () => {
    if (!diagramId || diagramId === 'new') return;

    try {
      console.log('RAJA: Refreshing revisions for diagram:', diagramId);
      const result = await getDiagramRevisionsAction(diagramId);
      if (result.success && result.data) {
        console.log('RAJA: Revisions refreshed successfully:', {
          diagramId,
          revisionCount: result.data.length,
          revisions: result.data.map(r => ({ version: r.version, id: r.id }))
        });
        setRevisions(result.data);
      } else {
        console.log('RAJA: Failed to refresh revisions:', result.error);
      }
    } catch (error) {
      console.error('RAJA: Error refreshing revisions:', error);
    }
  }, [diagramId]);

  return {
    revisions,
    currentViewingVersion: currentViewingVersion ?? latestVersion,
    latestVersion,
    isViewingLatest,
    isLoadingRevisions,
    isReverting,
    isCompilingRevision,
    revisionSvg,
    goToPreviousRevision,
    goToNextRevision,
    revertToRevision,
    getCurrentRevision,
    resetToLatest,
    refreshRevisions
  };
};
