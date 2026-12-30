export type MaybePromise<T> = T | Promise<T>;

export type ApiFeedbackUserInfo = Record<string, unknown>;

export type IgnoreUrlMatcher =
  | string
  | RegExp
  | ((url: string, context: CapturedApiContext) => boolean);

/** 提示条距视口边缘的像素数。同一方向同时设置两边时，优先 top 和 left。 */
export interface ApiFeedbackToastPosition {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export interface ApiFeedbackOptions {
  appId: string;
  endpoint?: string;
  submit?: ApiFeedbackSubmitter;
  shouldShowFeedback?: ShouldShowFeedback;
  ignoreUrls?: IgnoreUrlMatcher[];
  maxBodyLength?: number;
  toastCooldownMs?: number;
  /** 默认顶部居中，距顶 24px，视口宽度不超过 520px 时距顶 12px。 */
  toastPosition?: ApiFeedbackToastPosition;
  /** CSS 颜色值、变量名（--primary-color）或变量引用（var(--primary-color)）。 */
  themeColor?: string;
  redactKeys?: string[];
  labels?: Partial<ApiFeedbackLabels>;
}

export interface ApiFeedbackLabels {
  toastText: string;
  toastAction: string;
  drawerTitle: string;
  feedbackLabel: string;
  feedbackPlaceholder: string;
  privacyHint: string;
  screenshotHelp: string;
  captureScreenshot: string;
  recaptureScreenshot: string;
  removeScreenshot: string;
  submit: string;
  submitting: string;
  submitSuccess: string;
  submitSuccessDescription: string;
  submitError: string;
  close: string;
  screenshotUnavailable: string;
  screenshotCanceled: string;
  screenshotCurrentTabOnly: string;
  feedbackRequired: string;
}

export interface CapturedApiRequest {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface CapturedApiResponse {
  url?: string;
  status: number;
  statusText?: string;
  headers?: Record<string, string>;
}

export interface CapturedApiError {
  name?: string;
  message: string;
  stack?: string;
}

export interface CapturedApiContext {
  transport: 'fetch' | 'xhr' | 'manual';
  request: CapturedApiRequest;
  response?: CapturedApiResponse;
  responseBody?: unknown;
  responseText?: string;
  error?: CapturedApiError;
  duration: number;
  startedAt: string;
  endedAt: string;
}

export interface ApiFeedbackReason {
  code?: string | number;
  businessCode?: string | number;
  message?: string;
  reason?: string;
  toastText?: string;
  [key: string]: unknown;
}

export type ShouldShowFeedback = (
  context: CapturedApiContext
) => MaybePromise<boolean | ApiFeedbackReason>;

export interface ApiFeedbackController {
  setUserInfo(userInfo: ApiFeedbackUserInfo): void;
  clearUserInfo(): void;
  openFeedback(context?: Partial<CapturedApiContext>): void;
  uninstall(): void;
}

export interface ApiFeedbackMetadata {
  appId: string;
  pageUrl: string;
  pageTitle: string;
  timestamp: string;
  userAgent: string;
  viewport: {
    width: number;
    height: number;
    devicePixelRatio: number;
  };
  userInfo?: ApiFeedbackUserInfo;
  apiError: Array<Record<string, unknown>>;
}

export interface ApiFeedbackSubmitPayload {
  formData: FormData;
  metadata: ApiFeedbackMetadata;
  feedbackText: string;
  screenshot?: Blob;
}

export type ApiFeedbackSubmitter = (
  payload: ApiFeedbackSubmitPayload
) => MaybePromise<void>;
