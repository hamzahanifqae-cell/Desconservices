import { getClaimStatus } from '@/actions/claim';
import { ClaimPasswordView } from '@/components/claim-password';
import { AuthBackground } from '@/components/ui';

export const metadata = { title: 'View your password' };

export default async function ClaimPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const status = await getClaimStatus(token);

  if ('error' in status && status.error) {
    return (
      <div className="vx-basic">
        <AuthBackground />
        <div className="vx-basic-wrap">
          <main className="vx-basic-card">
            <a href="/" className="brand vx-basic-logo"><span className="brand-mark"><i className="bi bi-wrench-adjustable" /></span><span>Descon<b>services</b></span></a>
            <span className="auth-badge"><i className="bi bi-shield-lock" /> Secure password</span>
            <h4 className="auth-title">Link unavailable</h4>
            <p className="auth-lead">{status.error}</p>
            <a href="/client/login" className="btn btn-primary w-100">Go to sign in</a>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="vx-basic">
      <AuthBackground />
      <div className="vx-basic-wrap">
        <main className="vx-basic-card">
          <a href="/" className="brand vx-basic-logo"><span className="brand-mark"><i className="bi bi-wrench-adjustable" /></span><span>Descon<b>services</b></span></a>
          <span className="auth-badge"><i className="bi bi-shield-lock" /> Secure password</span>
          <h4 className="auth-title">
            {status.password ? 'Your password' : status.revealed ? 'Password already viewed' : 'Verify your email'}
          </h4>
          <p className="auth-lead">
            {status.password
              ? <>Hi {status.contactName}. Copy your password for <b>{status.companyName}</b> now.</>
              : status.revealed
                ? <>Hi {status.contactName}. This secure link for <b>{status.companyName}</b> was already used.</>
                : <>Hi {status.contactName}. We will send a one-time code to <b>{status.email}</b> for {status.companyName}. After you enter it, your password is shown once.</>}
          </p>
          <ClaimPasswordView
            token={token}
            email={status.email}
            otpSent={status.otpSent}
            alreadyRevealed={status.revealed}
            initialPassword={status.password}
          />
        </main>
      </div>
    </div>
  );
}
