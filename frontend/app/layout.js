import './globals.css';

export const metadata = {
  title: 'Secure API Key Vault',
  description: 'Admin Dashboard for Secure API Key Vault',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        {children}
      </body>
    </html>
  );
}