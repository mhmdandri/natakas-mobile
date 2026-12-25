import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import type { Scope } from "@/types/account";
import type { Transaction, TransactionType } from "@/types/transaction";

export type ModalName =
  | "transaction"
  | "editTransaction"
  | "transfer"
  | "account"
  | "group"
  | "joinGroup";

export type TransactionModalPayload = {
  type?: TransactionType;
  scope?: Scope;
  groupId?: string | null;
  isGroupAdmin?: boolean;
};

export type EditTransactionModalPayload = {
  transaction: Transaction;
  isGroupAdmin?: boolean;
};

export type TransferModalPayload = {
  defaultFromAccountId?: string;
  defaultToAccountId?: string;
};

export type JoinGroupModalPayload = {
  initialToken?: string;
  initialGroupId?: string;
};

export type AccountModalPayload = {
  scope?: Scope;
  groupId?: string | null;
};

type ModalPayloads = {
  transaction?: TransactionModalPayload;
  editTransaction?: EditTransactionModalPayload;
  transfer?: TransferModalPayload;
  account?: AccountModalPayload;
  group?: Record<string, never>;
  joinGroup?: JoinGroupModalPayload;
};

type ModalContextValue = {
  activeModal: ModalName | null;
  payloads: ModalPayloads;
  isOpen: (name: ModalName) => boolean;
  openModal: <K extends ModalName>(name: K, payload?: ModalPayloads[K]) => void;
  closeModal: (name?: ModalName) => void;
};

const ModalContext = createContext<ModalContextValue>({
  activeModal: null,
  payloads: {},
  isOpen: () => false,
  openModal: () => {},
  closeModal: () => {},
});

export function ModalProvider({ children }: { children: ReactNode }) {
  const [activeModal, setActiveModal] = useState<ModalName | null>(null);
  const [payloads, setPayloads] = useState<ModalPayloads>({});

  const isOpen = useCallback(
    (name: ModalName) => activeModal === name,
    [activeModal],
  );

  const openModal = useCallback(
    <K extends ModalName>(name: K, payload?: ModalPayloads[K]) => {
      setPayloads((prev) => ({ ...prev, [name]: payload }));
      setActiveModal(name);
    },
    [],
  );

  const closeModal = useCallback((name?: ModalName) => {
    setActiveModal((prev) => (!name || prev === name ? null : prev));
  }, []);

  return (
    <ModalContext.Provider
      value={{ activeModal, payloads, isOpen, openModal, closeModal }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  return useContext(ModalContext);
}
