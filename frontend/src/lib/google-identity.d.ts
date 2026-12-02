// Minimal ambient types for the Google Identity Services script
// (https://accounts.google.com/gsi/client), loaded via a <script> tag in
// index.html rather than npm -- it's not a module, it just defines
// `window.google`.
export {};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
          }): void;
          renderButton(
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_black" | "filled_blue";
              size?: "large" | "medium" | "small";
              shape?: "rectangular" | "pill" | "circle" | "square";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              width?: number;
            },
          ): void;
          prompt(
            notificationListener?: (notification: {
              isNotDisplayed(): boolean;
              isSkippedMoment(): boolean;
            }) => void,
          ): void;
        };
      };
    };
  }
}
