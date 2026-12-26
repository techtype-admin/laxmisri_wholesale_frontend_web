import Topbar from './Topbar';
import Main from './Main';
import Footer from './Footer';

export default function Layout({
  title,
  subtitle,
  toast = '',
  children,
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Topbar />
      <Main title={title} subtitle={subtitle} toast={toast}>
        {children}
      </Main>
      <Footer />
    </div>
  );
}