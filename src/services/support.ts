import { callBe } from 'src/utils/request';

// Intentions: the Contact us form's call (biveit-backend controllers/support_requests). Open to everyone, signed in
// or not; the BE answers 429 when the form's hourly limits are used up.

async function sendSupportRequest(email: string, message: string): Promise<void> {
  await callBe({ url: '/support/requests', method: 'POST', data: { email, message } });
}

export {
  sendSupportRequest,
};
