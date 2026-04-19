import { useState, useCallback, useRef } from 'react';
import { createPlanAction, updatePlanAction, generateFromPlanAction } from '@/app/actions/plan-actions';

export interface PlanManagerState {
  planContent: string;
  editablePlanContent: string;
  streamingPlanContent: string;
  currentPlanId: string;
  planStatus: string;
  planTitle: string;
  isEditingPlan: boolean;
  isPlanDirty: boolean;
  isPlanSaving: boolean;
  isPlanStreaming: boolean;
}

interface UsePlanManagerProps {
  workspaceId: string;
}

export function usePlanManager({ workspaceId }: UsePlanManagerProps) {
  const [planContent, setPlanContent] = useState('');
  const [editablePlanContent, setEditablePlanContent] = useState('');
  const [streamingPlanContent, setStreamingPlanContent] = useState('');
  const [currentPlanId, setCurrentPlanId] = useState('');
  const [planStatus, setPlanStatus] = useState('draft');
  const [planTitle, setPlanTitle] = useState('');
  const [isEditingPlan, setIsEditingPlan] = useState(false);
  const [isPlanDirty, setIsPlanDirty] = useState(false);
  const [isPlanSaving, setIsPlanSaving] = useState(false);
  const [isPlanStreaming, setIsPlanStreaming] = useState(false);

  const planContentRef = useRef('');
  planContentRef.current = planContent;

  const currentPlanIdRef = useRef('');
  currentPlanIdRef.current = currentPlanId;

  const setPlanFromAIResponse = useCallback(async (text: string) => {
    setPlanContent(text);
    setEditablePlanContent(text);
    setStreamingPlanContent('');
    setIsPlanStreaming(false);

    // Auto-save: create or update plan in DB
    try {
      setIsPlanSaving(true);
      if (currentPlanIdRef.current) {
        await updatePlanAction({
          planId: currentPlanIdRef.current,
          content: text,
        });
      } else if (workspaceId) {
        const result = await createPlanAction({
          workspaceId,
          content: text,
        });
        if (result.success && result.data) {
          setCurrentPlanId(result.data.id);
        }
      }
    } catch (error) {
      console.error('Failed to auto-save plan:', error);
    } finally {
      setIsPlanSaving(false);
    }
  }, [workspaceId]);

  const updatePlanLocally = useCallback((content: string) => {
    setEditablePlanContent(content);
    setIsPlanDirty(content !== planContentRef.current);
  }, []);

  const startEditing = useCallback(() => {
    setEditablePlanContent(planContent);
    setIsEditingPlan(true);
    setIsPlanDirty(false);
  }, [planContent]);

  const cancelEditing = useCallback(() => {
    setEditablePlanContent(planContent);
    setIsEditingPlan(false);
    setIsPlanDirty(false);
  }, [planContent]);

  const saveEditing = useCallback(async () => {
    if (!currentPlanIdRef.current || !isPlanDirty) return;

    try {
      setIsPlanSaving(true);
      await updatePlanAction({
        planId: currentPlanIdRef.current,
        content: editablePlanContent,
      });
      setPlanContent(editablePlanContent);
      setIsEditingPlan(false);
      setIsPlanDirty(false);
    } catch (error) {
      console.error('Failed to save plan:', error);
    } finally {
      setIsPlanSaving(false);
    }
  }, [editablePlanContent, isPlanDirty]);

  const savePlan = useCallback(async () => {
    if (!currentPlanIdRef.current) return;

    try {
      setIsPlanSaving(true);
      await updatePlanAction({
        planId: currentPlanIdRef.current,
        content: planContentRef.current,
      });
    } catch (error) {
      console.error('Failed to save plan:', error);
    } finally {
      setIsPlanSaving(false);
    }
  }, []);

  const generateFromPlan = useCallback(async (title: string, colorThemeId?: string, colorMode?: string) => {
    if (!currentPlanIdRef.current || !workspaceId) return null;

    try {
      setPlanStatus('generating');
      const result = await generateFromPlanAction({
        planId: currentPlanIdRef.current,
        workspaceId,
        title: title || planTitle || 'Untitled Diagram',
        colorThemeId,
        colorMode,
      });

      if (result.success && result.data) {
        return result.data.diagramId;
      }
      return null;
    } catch (error) {
      console.error('Failed to generate from plan:', error);
      setPlanStatus('approved');
      return null;
    }
  }, [workspaceId, planTitle]);

  const resetPlan = useCallback(() => {
    setPlanContent('');
    setEditablePlanContent('');
    setStreamingPlanContent('');
    setCurrentPlanId('');
    setPlanStatus('draft');
    setPlanTitle('');
    setIsEditingPlan(false);
    setIsPlanDirty(false);
    setIsPlanSaving(false);
    setIsPlanStreaming(false);
  }, []);

  const loadPlan = useCallback((plan: { id: string; content: string; status: string; title?: string | null }) => {
    setCurrentPlanId(plan.id);
    setPlanContent(plan.content);
    setEditablePlanContent(plan.content);
    setPlanStatus(plan.status);
    setPlanTitle(plan.title || '');
    setIsEditingPlan(false);
    setIsPlanDirty(false);
  }, []);

  return {
    planContent,
    editablePlanContent,
    streamingPlanContent,
    currentPlanId,
    planStatus,
    planTitle,
    isEditingPlan,
    isPlanDirty,
    isPlanSaving,
    isPlanStreaming,

    setPlanContent,
    setStreamingPlanContent,
    setIsPlanStreaming,
    setPlanStatus,
    setPlanTitle,
    setCurrentPlanId,

    setPlanFromAIResponse,
    updatePlanLocally,
    startEditing,
    cancelEditing,
    saveEditing,
    savePlan,
    generateFromPlan,
    resetPlan,
    loadPlan,

    planContentRef,
    currentPlanIdRef,
  };
}
