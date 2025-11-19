import { useState, useCallback, useEffect } from 'react';
import { ZOOM_CONFIG, type ZoomState } from '@/lib/diagram-types';

interface UseZoomControlsProps {
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
}

interface UseZoomControlsReturn extends ZoomState {
  hasDragged: boolean;
  setZoom: (newScale: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  fitToPage: () => void;
  startDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  updateZoomTransform: () => void;
}

export const useZoomControls = ({
  diagramContainerRef,
  svgWrapperRef
}: UseZoomControlsProps): UseZoomControlsReturn => {
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [zoomTranslateX, setZoomTranslateX] = useState<number>(0);
  const [zoomTranslateY, setZoomTranslateY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [hasDragged, setHasDragged] = useState<boolean>(false);
  const [lastMouseX, setLastMouseX] = useState<number>(0);
  const [lastMouseY, setLastMouseY] = useState<number>(0);

  const updateZoomTransform = useCallback(() => {
    if (svgWrapperRef.current) {
      const transformValue = `translate(${zoomTranslateX}px, ${zoomTranslateY}px) scale(${zoomScale})`;
      svgWrapperRef.current.style.transform = transformValue;
    }
  }, [zoomScale, zoomTranslateX, zoomTranslateY, svgWrapperRef]);

  const setZoom = useCallback((newScale: number) => {
    const clampedScale = Math.max(ZOOM_CONFIG.MIN_SCALE, Math.min(ZOOM_CONFIG.MAX_SCALE, newScale));
    setZoomScale(clampedScale);
  }, []);

  const zoomIn = useCallback(() => {
    setZoom(zoomScale + ZOOM_CONFIG.ZOOM_STEP);
  }, [zoomScale, setZoom]);

  const zoomOut = useCallback(() => {
    setZoom(zoomScale - ZOOM_CONFIG.ZOOM_STEP);
  }, [zoomScale, setZoom]);

  const resetZoom = useCallback(() => {
    setZoomScale(1);
    setZoomTranslateX(0);
    setZoomTranslateY(0);
  }, []);

  const fitToPage = useCallback(() => {
    if (!diagramContainerRef.current || !svgWrapperRef.current) return;

    const container = diagramContainerRef.current;
    const svgElement = svgWrapperRef.current.querySelector('svg');
    if (!svgElement) return;

    try {
      const containerRect = container.getBoundingClientRect();
      const svgRect = svgElement.getBBox();

      const containerWidth = containerRect.width - 80; // padding (40px on each side)
      const containerHeight = containerRect.height - 80; // padding (40px on each side)

      const scaleX = containerWidth / svgRect.width;
      const scaleY = containerHeight / svgRect.height;

      // Match working example exactly - limit to 100% max
      const calculatedScale = Math.min(scaleX, scaleY);
      const newScale = Math.min(calculatedScale, 1); // Don't zoom in beyond 100%

      // Calculate centering offset for the scaled SVG
      const scaledWidth = svgRect.width * newScale;
      const scaledHeight = svgRect.height * newScale;
      const centerX = (containerRect.width - scaledWidth) / 2;
      const centerY = (containerRect.height - scaledHeight) / 2;

      setZoomTranslateX(Math.max(0, centerX));
      setZoomTranslateY(Math.max(0, centerY));
      setZoomScale(newScale);
    } catch {
      resetZoom();
    }
  }, [resetZoom, diagramContainerRef, svgWrapperRef]);


  const startDrag = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    setHasDragged(false);

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    setLastMouseX(clientX);
    setLastMouseY(clientY);

    if (svgWrapperRef.current) {
      svgWrapperRef.current.style.cursor = 'grabbing';
    }

    e.preventDefault();
  }, [svgWrapperRef]);

  const handleDrag = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging || !diagramContainerRef.current || !svgWrapperRef.current) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - lastMouseX;
    const deltaY = clientY - lastMouseY;

    // Mark as dragged if mouse moved more than 5px (to distinguish from clicks)
    if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
      setHasDragged(true);
    }

    // Calculate new positions with boundaries
    const newTranslateX = zoomTranslateX + deltaX;
    const newTranslateY = zoomTranslateY + deltaY;

    // Get container and SVG dimensions for boundary calculation
    const containerRect = diagramContainerRef.current.getBoundingClientRect();
    const svgElement = svgWrapperRef.current.querySelector('svg');

    if (svgElement) {
      const svgRect = svgElement.getBBox();
      const scaledWidth = svgRect.width * zoomScale;
      const scaledHeight = svgRect.height * zoomScale;

      // Define boundaries - keep at least 100px of the diagram visible
      const maxTranslateX = containerRect.width - ZOOM_CONFIG.MIN_VISIBLE_SIZE;
      const minTranslateX = -(scaledWidth - ZOOM_CONFIG.MIN_VISIBLE_SIZE);
      const maxTranslateY = containerRect.height - ZOOM_CONFIG.MIN_VISIBLE_SIZE;
      const minTranslateY = -(scaledHeight - ZOOM_CONFIG.MIN_VISIBLE_SIZE);

      // Apply constraints
      const constrainedX = Math.max(minTranslateX, Math.min(maxTranslateX, newTranslateX));
      const constrainedY = Math.max(minTranslateY, Math.min(maxTranslateY, newTranslateY));

      setZoomTranslateX(constrainedX);
      setZoomTranslateY(constrainedY);
    } else {
      // Fallback if SVG not found
      setZoomTranslateX(newTranslateX);
      setZoomTranslateY(newTranslateY);
    }

    setLastMouseX(clientX);
    setLastMouseY(clientY);
  }, [isDragging, zoomTranslateX, zoomTranslateY, zoomScale, lastMouseX, lastMouseY, diagramContainerRef, svgWrapperRef]);

  const endDrag = useCallback(() => {
    const wasDragging = isDragging;
    const hadDragged = hasDragged;

    setIsDragging(false);

    // Reset hasDragged after a short delay to allow click event to check it
    setTimeout(() => {
      setHasDragged(false);
    }, 50);

    if (svgWrapperRef.current) {
      svgWrapperRef.current.style.cursor = 'grab';
    }

    console.log('Drag ended - wasDragging:', wasDragging, 'hadDragged:', hadDragged);
  }, [isDragging, hasDragged, svgWrapperRef]);

  // Update transform when zoom values change
  useEffect(() => {
    updateZoomTransform();
  }, [updateZoomTransform]);

  // Add event listeners for drag
  useEffect(() => {
    const container = diagramContainerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => handleDrag(e);
    const handleMouseUp = () => endDrag();
    const handleTouchMove = (e: TouchEvent) => handleDrag(e);
    const handleTouchEnd = () => endDrag();

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleDrag, endDrag, diagramContainerRef]);

  return {
    zoomScale,
    zoomTranslateX,
    zoomTranslateY,
    isDragging,
    hasDragged,
    lastMouseX,
    lastMouseY,
    setZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    fitToPage,
    startDrag,
    updateZoomTransform
  };
};
