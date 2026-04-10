export interface OnboardingCoachMarksProps {
  run: boolean;
  onRunEnd: () => void;
  /** User reached the last step or pressed Skip/Close — not called when the tour aborts because no DOM targets exist. */
  onFinishedOrSkipped?: () => void;
  /** When no step targets exist in the DOM, parent can clear its “already launched” guard and retry on a later render. */
  onTargetsUnavailable?: () => void;
  /** When the filtered step list is empty (e.g. manual tour while UI targets are missing). */
  onNoStepTargets?: () => void;
}
