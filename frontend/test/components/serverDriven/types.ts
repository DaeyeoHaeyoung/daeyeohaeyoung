// 서버 드리븐 UI 타입 정의

export interface ServerDrivenAction {
  type: 'navigate' | 'alert' | 'confirm' | 'logout' | 'deleteAccount';
  target?: string;
  message?: string;
  title?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: ServerDrivenAction;
}

export interface MenuItem {
  id: string;
  title: string;
  icon: string;
  color: string;
  action: ServerDrivenAction;
}

export interface StatItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface ComponentConfig {
  id: string;
  type: string;
  props: Record<string, any>;
}

export interface HeaderButtonConfig {
  title: string;
  loadingTitle?: string;
  variant?: 'primary' | 'secondary';
  size?: 'small' | 'medium' | 'large';
  action: {
    type: 'submitForm';
    confirmTitle?: string;
    confirmMessage?: string;
    successMessage?: string;
    apiEndpoint?: string;
  };
}

export interface PageConfig {
  version: string;
  pageId: string;
  title: string;
  headerButton?: HeaderButtonConfig;
  components: ComponentConfig[];
}

// 컴포넌트별 props 타입
export interface ProfileHeaderProps {
  showEditButton?: boolean;
  showRating?: boolean;
}

export interface AccountHighlightProps {
  showBalance?: boolean;
  maskAccount?: boolean;
}

export interface StatsGridProps {
  title?: string;
  stats: StatItem[];
}

export interface MenuListProps {
  title?: string;
  variant?: 'default' | 'danger';
  items: MenuItem[];
}

// 폼 관련 타입들
export interface FormField {
  id: string;
  type: 'text' | 'textarea' | 'price' | 'number' | 'email' | 'password';
  label: string;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  multiline?: boolean;
  height?: number;
  suffix?: string;
}

export interface FormSectionProps {
  title?: string;
  fields: FormField[];
}

export interface LocationPickerProps {
  title?: string;
  autoDetect?: boolean;
  showRefreshButton?: boolean;
  hint?: string;
}

export interface SubmitButtonProps {
  title: string;
  loadingTitle?: string;
  variant?: 'primary' | 'secondary';
  action: {
    type: 'submitForm';
    confirmTitle?: string;
    confirmMessage?: string;
    successMessage?: string;
    apiEndpoint?: string;
  };
}
