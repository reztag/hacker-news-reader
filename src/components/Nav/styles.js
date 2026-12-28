import styled, { keyframes } from 'styled-components';
import { tablet } from 'styles/mediaQueries';

const HEIGHT = 64;

const spin = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

export const Header = styled.header`
  background-color: ${({ theme }) => theme.backgroundSecondary};
  height: ${HEIGHT}px;
  color: ${({ theme }) => theme.text};
  width: 100%;
  box-shadow: 0 1px 0 0 black;
  position: fixed;
  top: 0;
  z-index: 2;

  ${tablet} {
    position: relative;
    height: auto;
  }
`;

export const Content = styled.div`
  height: 100%;
  width: 100%;
  max-width: 85%;
  margin-left: auto;
  margin-right: auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 16px;

  ${tablet} {
    max-width: 96%;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    justify-items: stretch;
    padding-top: 10px;
    padding-bottom: 10px;
    height: auto;
  }
`;

export const NavSection = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

export const CenterSection = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  min-width: 0;

  ${tablet} {
    &:empty {
      display: none;
    }
  }
`;

export const RightSection = styled(NavSection)`
  justify-self: end;

  ${tablet} {
    justify-self: stretch;
    justify-content: flex-end;
    gap: 8px;
  }
`;

export const Brand = styled.h1`
  margin: 0;
  color: ${({ theme }) => theme.textSecondary};
  font-size: 27px;
  font-weight: 300;
  letter-spacing: 0.01em;
`;

export const Spacer = styled.div`
  height: ${HEIGHT}px;

  ${tablet} {
    display: none;
  }
`;

export const ControlButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 38px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.border};
  background: ${({ theme }) => theme.background};
  color: ${({ theme }) => theme.text};
  cursor: pointer;
  font: inherit;
  transition:
    background-color 120ms ease,
    border-color 120ms ease,
    transform 120ms ease;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.backgroundSecondary};
    border-color: ${({ theme }) => theme.textSecondary};
    transform: translateY(-1px);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.7;
  }

  ${tablet} {
    padding-inline: 9px;
  }
`;

export const ControlIcon = styled.span`
  display: inline-flex;
  width: 16px;
  height: 16px;

  svg {
    width: 16px;
    height: 16px;
  }

  svg.spinning {
    animation: ${spin} 1s linear infinite;
  }
`;

export const ControlLabel = styled.span`
  font-size: 15px;
  font-weight: 500;
`;

export const StatusPill = styled.div`
  min-height: 42px;
  max-width: 100%;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.border};
  color: ${({ theme }) => theme.textSecondary};
  background: ${({ theme }) => theme.background};
  display: inline-flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;

  ${tablet} {
    justify-content: center;
    white-space: normal;
    border-radius: 20px;
    padding-top: 8px;
    padding-bottom: 8px;
  }
`;

export const StatusText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 15px;
`;

export const FeedSelectWrapper = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
`;

export const FeedSelect = styled.select`
  appearance: none;
  -webkit-appearance: none;
  min-height: 36px;
  padding: 0 32px 0 14px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.border};
  background: ${({ theme }) => theme.background};
  color: ${({ theme }) => theme.text};
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;

  &:hover,
  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.textSecondary};
  }
`;

export const FeedSelectChevron = styled.span`
  position: absolute;
  right: 10px;
  display: inline-flex;
  width: 14px;
  height: 14px;
  pointer-events: none;
  color: ${({ theme }) => theme.textSecondary};

  svg {
    width: 14px;
    height: 14px;
  }
`;

export const SearchPill = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 260px;
  max-width: 100%;

  ${tablet} {
    width: 100%;
  }
`;

export const SearchInput = styled.input`
  width: 100%;
  min-height: 38px;
  padding: 0 32px 0 14px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.border};
  background: ${({ theme }) => theme.background};
  color: ${({ theme }) => theme.text};
  font: inherit;
  font-size: 14px;

  &::placeholder {
    color: ${({ theme }) => theme.textSecondary};
  }

  &::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
  }

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.textSecondary};
  }
`;

export const SearchClearButton = styled.button`
  position: absolute;
  right: 8px;
  border: 0;
  background: none;
  color: ${({ theme }) => theme.textSecondary};
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  padding: 2px 6px;

  &:hover {
    color: ${({ theme }) => theme.text};
  }
`;

export const IconControlButton = styled(ControlButton)`
  padding: 0;
  width: 38px;
  justify-content: center;
`;

export const ModalBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 20;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

export const ModalDialog = styled.div`
  width: 100%;
  max-width: 460px;
  border-radius: 12px;
  border: 1px solid ${({ theme }) => theme.border};
  background: ${({ theme }) => theme.backgroundSecondary};
  color: ${({ theme }) => theme.text};
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
  overflow: hidden;
`;

export const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid ${({ theme }) => theme.border};
`;

export const ModalTitle = styled.h2`
  margin: 0;
  font-size: 18px;
  font-weight: 600;
`;

export const ModalCloseButton = styled.button`
  background: none;
  border: 0;
  color: ${({ theme }) => theme.textSecondary};
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  padding: 4px 8px;

  &:hover {
    color: ${({ theme }) => theme.text};
  }
`;

export const ModalBody = styled.div`
  padding: 16px 20px 20px;
  font-size: 14px;
  line-height: 1.55;

  p {
    margin: 0 0 12px;
  }

  p:last-child {
    margin-bottom: 0;
  }

  code {
    padding: 2px 6px;
    border-radius: 4px;
    background: ${({ theme }) => theme.background};
    border: 1px solid ${({ theme }) => theme.border};
    font-size: 12px;
  }
`;

export const ModalList = styled.ul`
  margin: 0 0 14px;
  padding-left: 18px;
  list-style: disc;

  li {
    margin-bottom: 6px;
  }
`;

export const ModalLink = styled.a`
  color: ${({ theme }) => theme.text};
  text-decoration: underline;
`;
