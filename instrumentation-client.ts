import posthog from 'posthog-js';
import { isLiveSite, POSTHOG_OPTIONS } from '@/lib/analytics';

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

if (token && isLiveSite(window.location.host)) posthog.init(token, POSTHOG_OPTIONS);
