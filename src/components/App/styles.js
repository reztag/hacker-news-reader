import styled from 'styled-components';
import { tablet } from 'styles/mediaQueries';

export const Wrapper = styled.div`
  width: 85%;
  margin-left: auto;
  margin-right: auto;
  height: 100%;
  overflow: hidden;
  padding-bottom: 200px;

  ${tablet} {
    width: 96%;
  }
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin: 20px 0 16px;
`;

export const FeedTabs = styled.div`
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

export const FeedTab = styled.button`
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid ${({ theme, $active }) => ($active ? theme.textSecondary : theme.border)};
  background: ${({ theme, $active }) => ($active ? theme.backgroundSecondary : 'transparent')};
  color: ${({ theme, $active }) => ($active ? theme.text : theme.textSecondary)};
  font: inherit;
  font-size: 14px;
  font-weight: ${({ $active }) => ($active ? 600 : 500)};
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;

  &:hover {
    color: ${({ theme }) => theme.text};
    border-color: ${({ theme }) => theme.textSecondary};
  }
`;

export const FilterBox = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  flex: 0 1 280px;
  min-width: 180px;
`;

export const FilterInput = styled.input`
  width: 100%;
  min-height: 34px;
  padding: 0 32px 0 14px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.border};
  background: ${({ theme }) => theme.backgroundSecondary};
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

export const ClearFilterButton = styled.button`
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

export const StateCard = styled.div`
  background-color: transparent;
  color: ${({ theme }) => theme.text};
  padding: 48px 24px;
  min-height: 50vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 24px;
`;

export const StateSubMessage = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.textSecondary};
  font-size: 18px;
  line-height: 1.5;
  max-width: 500px;
`;

export const StateMessage = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.textSecondary};
  font-size: 27px;
  font-weight: 300;
  letter-spacing: 0.01em;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
`;

export const RetryButton = styled.button`
  border: 0;
  border-radius: 999px;
  padding: 12px 24px;
  cursor: pointer;
  background-color: ${({ theme }) => theme.textSecondary};
  color: ${({ theme }) => theme.background};
  font: inherit;
  font-size: 15px;
  font-weight: 500;
  transition: opacity 120ms ease;

  &:hover {
    opacity: 0.9;
  }
`;

export const InlineMessage = styled.div`
  padding: 28px 0 40px;
  color: ${({ theme }) => theme.textSecondary};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;
  width: 100%;
`;

export const LoaderMessage = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.textSecondary};
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.5;
`;
