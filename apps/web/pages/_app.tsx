import type { AppProps } from 'next/app';
import { useEffect } from 'react';
import Layout from '../components/Layout';
import { useUIStore } from '../lib/store';
import '../styles/globals.css';

export default function App({ Component, pageProps }: AppProps) {
  const { theme } = useUIStore();

  // Apply theme class on initial render
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}
