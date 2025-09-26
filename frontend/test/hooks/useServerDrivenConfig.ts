import { useState, useEffect } from 'react';
import { PageConfig } from '@/components/serverDriven/types';
import profileConfig from '@/data/serverDriven/profileConfig.json';
import writeConfig from '@/data/serverDriven/writeConfig.json';
import chatConfig from '@/data/serverDriven/chatConfig.json';
import homeConfig from '@/data/serverDriven/homeConfig.json';

// 설정 파일 매핑
const configMap: Record<string, PageConfig> = {
  profile: profileConfig,
  write: writeConfig,
  chat: chatConfig,
  home: homeConfig,
  // 나중에 다른 탭들 추가
  // home: homeConfig,
  // chat: chatConfig,
  // menu: menuConfig,
};

export function useServerDrivenConfig(pageId: string) {
  const [config, setConfig] = useState<PageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadConfig = () => {
      try {
        setLoading(true);
        setError(null);

        // 정적 import된 설정에서 로드
        const pageConfig = configMap[pageId];

        if (!pageConfig) {
          throw new Error(`Configuration for page '${pageId}' not found`);
        }

        setConfig(pageConfig);
      } catch (err) {
        console.error(`Failed to load config for ${pageId}:`, err);
        setError(`Failed to load configuration for ${pageId}`);
      } finally {
        setLoading(false);
      }
    };

    loadConfig();
  }, [pageId]);

  return { config, loading, error };
}
