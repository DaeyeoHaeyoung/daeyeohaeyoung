import { useState, useEffect } from 'react';
import { PageConfig } from '@/components/serverDriven/types';

// 동적 import를 사용하여 JSON 파일 로드
const loadConfig = async (pageId: string): Promise<PageConfig> => {
  try {
    let config;
    switch (pageId) {
      case 'profile':
        config = await import('@/data/serverDriven/profileConfig.json');
        break;
      case 'write':
        config = await import('@/data/serverDriven/writeConfig.json');
        break;
      case 'chat':
        config = await import('@/data/serverDriven/chatConfig.json');
        break;
      case 'home':
        config = await import('@/data/serverDriven/homeConfig.json');
        break;
      default:
        throw new Error(`Configuration for page '${pageId}' not found`);
    }
    return config.default;
  } catch (error) {
    console.error(`Failed to load config for ${pageId}:`, error);
    throw error;
  }
};

export function useServerDrivenConfig(pageId: string) {
  const [config, setConfig] = useState<PageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadConfigData = async () => {
      try {
        setLoading(true);
        setError(null);

        const pageConfig = await loadConfig(pageId);
        setConfig(pageConfig);
      } catch (err) {
        console.error(`Failed to load config for ${pageId}:`, err);
        setError(`Failed to load configuration for ${pageId}`);
      } finally {
        setLoading(false);
      }
    };

    loadConfigData();
  }, [pageId]);

  return { config, loading, error };
}
