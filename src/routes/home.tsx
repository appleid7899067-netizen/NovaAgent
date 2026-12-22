import { useState } from "react";
import { PrefetchPageLinks, useLocation } from "react-router";
import { getLockedCloudHost } from "#/api/agent-server-config";
import { useActiveBackend } from "#/contexts/active-backend-context";
import { FeedbackButton } from "#/components/features/feedback/feedback-button";
import { HomeChatLauncher } from "#/components/features/home/home-chat-launcher";
import { LlmNotConfiguredBanner } from "#/components/features/home/llm-not-configured-banner";
import { PanuphanWelcomeScreen } from "#/components/features/home/panuphan-welcome-screen";
import {
  isOnboardingPreviewActive,
  OnboardingHost,
} from "#/components/features/onboarding";

<PrefetchPageLinks page="/conversations/:conversationId" />;

function HomeScreen() {
  const location = useLocation();
  const { backend } = useActiveBackend();
  const [hasEnteredWorkspace, setHasEnteredWorkspace] = useState(false);
  const showFeedback =
    backend.kind === "local" &&
    !getLockedCloudHost() &&
    Boolean(import.meta.env.VITE_POSTHOG_SURVEY_ID);
  const isPreview = isOnboardingPreviewActive(location.search);

  if (!hasEnteredWorkspace && !isPreview) {
    return (
      <PanuphanWelcomeScreen
        onEnter={() => setHasEnteredWorkspace(true)}
      />
    );
  }

  return (
    <div
      data-testid="home-screen"
      className="custom-scrollbar-always h-full overflow-y-auto rounded-xl bg-transparent px-4 md:px-0 lg:px-10.5"
    >
      {showFeedback && (
        <div className="hidden justify-end pt-3 md:flex">
          <FeedbackButton />
        </div>
      )}
      <div className="md:px-4 lg:px-0">
        <LlmNotConfiguredBanner />
      </div>

      <HomeChatLauncher />

      {!isPreview ? <OnboardingHost /> : null}
    </div>
  );
}

export default HomeScreen;
