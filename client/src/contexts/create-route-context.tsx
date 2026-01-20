import { createContext, useContext, useState, ReactNode } from "react";

interface CreateRouteContextType {
  isOpen: boolean;
  openCreateSheet: () => void;
  closeCreateSheet: () => void;
}

const CreateRouteContext = createContext<CreateRouteContextType | undefined>(undefined);

export function CreateRouteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openCreateSheet = () => setIsOpen(true);
  const closeCreateSheet = () => setIsOpen(false);

  return (
    <CreateRouteContext.Provider value={{ isOpen, openCreateSheet, closeCreateSheet }}>
      {children}
    </CreateRouteContext.Provider>
  );
}

export function useCreateRoute() {
  const context = useContext(CreateRouteContext);
  if (context === undefined) {
    throw new Error("useCreateRoute must be used within a CreateRouteProvider");
  }
  return context;
}
