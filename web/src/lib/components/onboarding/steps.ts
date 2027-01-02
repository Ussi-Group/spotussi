import { m } from '#lib/paraglide/messages.js';

// First-run steps, in order: the owner password (/setup, password mode
// only), then the Spotify guide at /welcome?step=… One meter channel each.
export const ONBOARDING = [
	{ id: 'owner', label: m.steps_owner() },
	{ id: 'app', label: m.steps_app() },
	{ id: 'client', label: m.steps_client() },
	{ id: 'connect', label: m.steps_connect() },
	{ id: 'timezone', label: m.steps_timezone() },
	{ id: 'history', label: m.steps_history() }
] as const;

export type OnboardingStep = (typeof ONBOARDING)[number]['id'];
export type GuideStep = Exclude<OnboardingStep, 'owner'>;
