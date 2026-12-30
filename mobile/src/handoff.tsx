import React, { createContext, useCallback, useContext, useRef } from 'react';
import type { ToolHandoffPayload } from '../../src/utils/toolChaining';

interface HandoffContextValue {
  sendToTool: (targetToolId: string, payload: Omit<ToolHandoffPayload, 'timestamp'>) => void;
  consumeHandoff: () => ToolHandoffPayload | null;
}

const HandoffContext = createContext<HandoffContextValue>({
  sendToTool: () => {},
  consumeHandoff: () => null,
});

export const ToolHandoffProvider = ({
  onNavigateTool,
  children,
}: {
  onNavigateTool: (toolId: string) => void;
  children: React.ReactNode;
}) => {
  const pendingRef = useRef<ToolHandoffPayload | null>(null);

  const sendToTool = useCallback(
    (targetToolId: string, payload: Omit<ToolHandoffPayload, 'timestamp'>) => {
      pendingRef.current = { ...payload, timestamp: Date.now() };
      onNavigateTool(targetToolId);
    },
    [onNavigateTool]
  );

  const consumeHandoff = useCallback(() => {
    const val = pendingRef.current;
    pendingRef.current = null;
    return val;
  }, []);

  return (
    <HandoffContext.Provider value={{ sendToTool, consumeHandoff }}>
      {children}
    </HandoffContext.Provider>
  );
};

export const useToolHandoff = () => useContext(HandoffContext);
