import * as Network from "expo-network";
import { useEffect, useState } from "react";

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;

    async function checkConnection() {
      const state = await Network.getNetworkStateAsync();

      if (mounted) {
        setIsConnected(
          state.isConnected === true && state.isInternetReachable !== false,
        );
      }
    }

    checkConnection();

    const interval = setInterval(checkConnection, 3000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return { isConnected };
}
