import { callBe } from 'src/utils/request';
import type {
  AdminSupportRequest, AdminUser, AiCostReport, AiCostSeries, FeatureFlags, PlatformStatus, ProjectDeployments, ProjectPlan, ProjectPlanRequest, ProjectStatus,
  SandboxMode, ServerUsage,
} from 'src/types/admin';
import type { AiMessage } from 'src/types/chat';
import type { User } from 'src/types/user';
import type { DnsRecord, DomainContact, DomainVerification, RegistrarDomain } from 'src/types/domains';

// Intentions: the admin dashboard's calls (biveit-backend controllers/admin). Admins only -- the BE answers
// 403 to anyone else, whatever the FE shows.
// The queries using these are keyed under ADMIN_QUERY_KEY, which main.tsx keeps out of the persisted cache:
// the platform's internals have no business sitting in localStorage.

const ADMIN_QUERY_KEY = 'admin';

// What the agents cost in [since, until) (ISO datetimes), per user and per project.
async function getAiCostReport(since: string, until: string): Promise<AiCostReport> {
  return callBe({ url: '/admin/ai-usage', params: { since, until } });
}

// One project's cost over [since, until), per hour for a short range, per day for a longer one.
async function getProjectAiCost(projectId: number, since: string, until: string): Promise<AiCostSeries> {
  return callBe({ url: `/admin/ai-usage/projects/${projectId}`, params: { since, until } });
}

async function getServerUsage(): Promise<ServerUsage> {
  return callBe('/admin/server-usage');
}

async function getPlatformStatus(): Promise<PlatformStatus> {
  return callBe('/admin/platform');
}

// What people sent through Contact us, open or answered, newest first.
async function getSupportRequests(isAnswered: boolean): Promise<AdminSupportRequest[]> {
  return callBe({ url: '/admin/support-requests', params: { answered: isAnswered } });
}

// 409 when another admin got there first.
async function markSupportRequestAnswered(requestId: number): Promise<void> {
  await callBe({ method: 'POST', url: `/admin/support-requests/${requestId}/answered` });
}

// Every user, guests too, newest signup first. The page sorts and filters them itself.
async function getUsers(): Promise<AdminUser[]> {
  return callBe('/admin/users');
}

// "View as" the user: the BE swaps this browser's session for one as them (an hour, or until the banner's Exit).
async function impersonateUser(userId: number): Promise<User> {
  return callBe({ method: 'POST', url: `/admin/users/${userId}/impersonate` });
}

async function getProjectStatus(projectId: number): Promise<ProjectStatus> {
  return callBe(`/admin/projects/${projectId}`);
}

// Turns the project off: its agents' runners, its dev servers, its container. Nothing on disk is touched,
// so the owner opening it again brings it all back.
// Turns the project back on, as its owner opening it would: the agent's session, and the dev environment once it's
// building. Runs in the background on the BE: watch getProjectStatus's is_running.
async function startProject(projectId: number): Promise<{ status: 'starting' }> {
  return callBe({ url: `/admin/projects/${projectId}/start`, method: 'POST' });
}

async function stopProject(projectId: number): Promise<unknown> {
  return callBe({ url: `/admin/projects/${projectId}/stop`, method: 'POST' });
}

// Brings the project's dev environment back up (container, dev servers, dev site), as its owner opening it would.
// Runs in the background on the BE: watch getProjectStatus's devenv. 409 BUILDING_NOT_STARTED with no app yet.
async function startDevServers(projectId: number): Promise<{ status: 'starting' }> {
  return callBe({ url: `/admin/projects/${projectId}/dev-servers/start`, method: 'POST' });
}

// Every message of any conversation, oldest first: a read-only look at a project's chat.
async function getConversationMessages(conversationId: number): Promise<AiMessage[]> {
  return callBe(`/admin/conversations/${conversationId}/messages`);
}

// The admin twin of chat.ts' getConversationFileUrl, for the attachments in that view (the owner's route is theirs only).
function getConversationFileUrl(conversationId: number, path: string) {
  return `${import.meta.env.VITE_API_BASE_URL}/admin/conversations/${conversationId}/files?path=${encodeURIComponent(path)}`;
}

async function getProjectDeployments(projectId: number): Promise<ProjectDeployments> {
  return callBe(`/admin/projects/${projectId}/deployments`);
}

// Sets the site's domains (REPLACING its current ones; none = the default <hash>.<PROD_DOMAIN>), then deploys
// what's in the project's workspace now. The rollout runs in the background: watch getProjectDeployments.
async function deployProject(projectId: number, domains: string[]): Promise<{ run_id: string; commit: string }> {
  return callBe({ url: `/admin/projects/${projectId}/deployments`, method: 'POST', data: { domains } });
}

// A project's plan, set by hand: read it, give it one (only when it has none), change an admin-set one, or delete
// whichever it has (a bought one keeps billing at Polar). Each change makes the BE fulfil the project right away.
async function getProjectPlan(projectId: number): Promise<{ plan: ProjectPlan | null }> {
  return callBe(`/admin/projects/${projectId}/plan`);
}

async function saveProjectPlan(projectId: number, request: ProjectPlanRequest, isNew: boolean): Promise<{ plan: ProjectPlan }> {
  return callBe({ url: `/admin/projects/${projectId}/plan`, method: isNew ? 'POST' : 'PUT', data: request });
}

async function deleteProjectPlan(projectId: number): Promise<{ plan: null }> {
  return callBe({ url: `/admin/projects/${projectId}/plan`, method: 'DELETE' });
}

// The calling admin's OWN sandbox mode: test payments and sandbox domains, together. Only their purchases from now
// on -- ones already made stay where they were made. Everyone without a choice of their own follows the server's mode.
async function getSandboxMode(): Promise<SandboxMode> {
  return callBe('/admin/sandbox-mode');
}

async function getFeatures(): Promise<FeatureFlags> {
  return callBe('/admin/features');
}

// For everyone, at once. Answers the flags as they are now.
async function setFeature(key: string, isEnabled: boolean): Promise<FeatureFlags> {
  return callBe({ url: `/admin/features/${key}`, method: 'PUT', data: { enabled: isEnabled } });
}

// true: sandbox, false: live, null: back to the server's default.
async function setSandboxMode(sandbox: boolean | null): Promise<SandboxMode> {
  return callBe({ url: '/admin/sandbox-mode', method: 'PUT', data: { sandbox } });
}

// The domain test bench (/admin/domain-name-test): the registrar primitives, raw. Sandbox only -- the BE answers
// 409 NOT_SANDBOX while it points at the live registrar. Refusals carry the registrar's message as `detail`.
const DOMAIN_TEST_URL = '/admin/domain-test';
const _toDomainUrl = (domainName: string) => `${DOMAIN_TEST_URL}/domains/${encodeURIComponent(domainName)}`;

// ICANN email verifications still pending. New domains show up ~10 minutes after purchase.
async function listTestVerifications(): Promise<DomainVerification[]> {
  return callBe(`${DOMAIN_TEST_URL}/verifications`);
}

// Throttled by the registrar: once per 15 minutes per verification (429 otherwise).
async function resendTestVerification(verificationId: number): Promise<{ nextEligibleAt?: string }> {
  return callBe({ url: `${DOMAIN_TEST_URL}/verifications/${verificationId}/resend`, method: 'POST' });
}

async function getDomainTestAccount(): Promise<{ username: string; balance_usd: number }> {
  return callBe(`${DOMAIN_TEST_URL}/account`);
}

async function listTestDomains(): Promise<{ domains?: RegistrarDomain[]; totalCount?: number }> {
  return callBe(`${DOMAIN_TEST_URL}/domains`);
}

async function registerTestDomain(domain: string, years: number, registrant: DomainContact): Promise<unknown> {
  return callBe({ url: `${DOMAIN_TEST_URL}/domains`, method: 'POST', data: { domain, years, registrant } });
}

async function getTestDomain(domainName: string): Promise<RegistrarDomain> {
  return callBe(_toDomainUrl(domainName));
}

async function updateTestDomain(
  domainName: string,
  changes: { autorenewEnabled?: boolean; privacyEnabled?: boolean; locked?: boolean },
): Promise<RegistrarDomain> {
  return callBe({ url: _toDomainUrl(domainName), method: 'PATCH', data: changes });
}

async function renewTestDomain(domainName: string, years: number): Promise<unknown> {
  return callBe({ url: `${_toDomainUrl(domainName)}/renew`, method: 'POST', data: { years } });
}

async function setTestNameservers(domainName: string, nameservers: string[]): Promise<RegistrarDomain> {
  return callBe({ url: `${_toDomainUrl(domainName)}/nameservers`, method: 'PUT', data: { nameservers } });
}

async function getTestAuthCode(domainName: string): Promise<{ auth_code: string }> {
  return callBe(`${_toDomainUrl(domainName)}/auth-code`);
}

async function listTestRecords(domainName: string): Promise<DnsRecord[]> {
  return callBe(`${_toDomainUrl(domainName)}/records`);
}

// With record.id: replaces that record; without: adds one.
async function saveTestRecord(domainName: string, record: DnsRecord): Promise<DnsRecord> {
  return record.id
    ? callBe({ url: `${_toDomainUrl(domainName)}/records/${record.id}`, method: 'PUT', data: record })
    : callBe({ url: `${_toDomainUrl(domainName)}/records`, method: 'POST', data: record });
}

async function deleteTestRecord(domainName: string, recordId: number): Promise<unknown> {
  return callBe({ url: `${_toDomainUrl(domainName)}/records/${recordId}`, method: 'DELETE' });
}

export {
  ADMIN_QUERY_KEY,
  getAiCostReport,
  getProjectAiCost,
  getServerUsage,
  getPlatformStatus,
  getUsers,
  impersonateUser,
  getSupportRequests,
  markSupportRequestAnswered,
  getProjectStatus,
  startProject,
  stopProject,
  startDevServers,
  getConversationMessages,
  getConversationFileUrl,
  getProjectDeployments,
  deployProject,
  getProjectPlan,
  saveProjectPlan,
  deleteProjectPlan,
  getFeatures,
  setFeature,
  getSandboxMode,
  setSandboxMode,
  getDomainTestAccount,
  listTestDomains,
  registerTestDomain,
  getTestDomain,
  updateTestDomain,
  renewTestDomain,
  setTestNameservers,
  getTestAuthCode,
  listTestRecords,
  saveTestRecord,
  deleteTestRecord,
  listTestVerifications,
  resendTestVerification,
};
