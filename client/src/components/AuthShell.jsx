import { Receipt, CheckCircle2 } from "lucide-react";

const HIGHLIGHTS = [
  "Create polished invoices in seconds",
  "Track invoice history and payment status",
  "Export and share client-ready PDF bills",
];

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-container">
        <section className="auth-welcome">
          <div className="auth-brand">
            <Receipt size={30} />
            <span>BillCraft</span>
          </div>

          <div className="auth-welcome-body">
            <span className="auth-badge">Smart Invoicing Platform</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>

            <ul className="auth-highlights">
              {HIGHLIGHTS.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={18} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="auth-welcome-footer">
            Built for freelancers, studios, and growing businesses.
          </p>
        </section>

        <section className="auth-form-panel">{children}</section>
      </div>
    </div>
  );
}

export default AuthShell;
