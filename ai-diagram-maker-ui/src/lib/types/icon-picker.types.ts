/**
 * Type definitions for Icon Picker feature
 */

/**
 * Icon data structure from API
 */
export interface Icon {
  id: string;
  name: string;
  url: string;
  categories: string[];
  description?: string;
  tags?: string[];
  source: 'terrastruct' | 'local';
}

/**
 * Category data structure
 */
export interface Category {
  id: string;
  name: string;
  description?: string;
  iconCount?: number;
}

/**
 * Icon picker modal state
 */
export interface IconPickerState {
  isOpen: boolean;
  selectedNodeId: string | null;
  currentIconUrl: string | null;
  selectedCategory: string | null;
  searchQuery: string;
}

/**
 * Icon picker modal props
 */
export interface IconPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectIcon: (iconUrl: string) => void;
  currentIconUrl?: string | null;
  nodeId?: string | null;
}

/**
 * Icon card component props
 */
export interface IconCardProps {
  icon: Icon;
  isSelected?: boolean;
  onClick: (icon: Icon) => void;
  variant?: 'default' | 'compact';
}

/**
 * Icon grid component props
 */
export interface IconGridProps {
  icons: Icon[];
  selectedIconUrl?: string | null;
  onSelectIcon: (icon: Icon) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  hasMore?: boolean;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  onShowAll?: () => void;
}

/**
 * Category selector props
 */
export interface CategorySelectorProps {
  categories: Category[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  isLoading?: boolean;
}

/**
 * Icon search input props
 */
export interface IconSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  placeholder?: string;
}

/**
 * Icon search filters
 */
export interface IconSearchFilters {
  query?: string;
  categories?: string[];
  tags?: string[];
  source?: 'terrastruct' | 'local' | 'all';
  limit?: number;
}

/**
 * Icon search response from API
 */
export interface IconSearchResponse {
  icons: Icon[];
  total: number;
  query?: string;
  categories?: string[];
}

/**
 * SVG node click event data
 */
export interface SvgNodeClickEvent {
  nodeId: string;
  element: SVGElement;
  iconUrl: string | null;
  boundingBox: DOMRect;
}

/**
 * Icon replacement result
 */
export interface IconReplacementResult {
  success: boolean;
  updatedCode?: string;
  error?: string;
  nodeId: string;
  oldIconUrl: string | null;
  newIconUrl: string | null;
}

/**
 * Hook return type for useIconPicker
 */
export interface UseIconPickerReturn {
  // State
  isOpen: boolean;
  selectedNodeId: string | null;
  currentIconUrl: string | null;

  // Actions
  openPicker: (nodeId: string, currentIconUrl?: string | null) => void;
  closePicker: () => void;
  selectIcon: (iconUrl: string) => void;
  deleteIcon: (nodeId?: string) => void;

  // Handler for SVG clicks
  handleSvgNodeClick: (event: SvgNodeClickEvent) => void;

  // Helper to get current icon URL from D2 code
  getCurrentIconUrl: (nodeId: string, code: string) => string | null;
}

/**
 * Hook return type for useIconSearch
 */
export interface UseIconSearchReturn {
  // State
  searchQuery: string;
  selectedCategory: string | null;
  categories: Category[];
  icons: Icon[];
  // Pagination
  hasMore: boolean;
  loadMore: () => void;
  // Fetching next page
  isFetchingMore: boolean;

  // Loading states
  isLoadingCategories: boolean;
  isLoadingIcons: boolean;
  isSearching: boolean;

  // Actions
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (categoryId: string | null) => void;
  clearSearch: () => void;

  // Error states
  categoriesError: Error | null;
  iconsError: Error | null;
}
