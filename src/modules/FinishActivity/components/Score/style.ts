import styled from 'styled-components/native';
import theme from '../../../../styles/theme';

interface ScoreProps {
  color: string;
}

export const ScoreWrapper = styled.View<ScoreProps>`
  flex: 1;
  width: 100%;
  align-items: center;
  background-color: #fff;
  padding-bottom: 16px;
  border-radius: 16px;

  /* border-color: ${props => props.color};
  border-width: 2px; */
`;

export const ScoreHeader = styled.View<ScoreProps>`
  background-color: ${props => props.color};
  border-radius: 16px;
  border-color: ${props => props.color};
  border-width: 2px;

  justify-content: center;
  align-items: center;

  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  padding: 8px;
  width: 100%;
`;

export const ScoreText = styled.Text`
  font-size: 24px;
  font-family: ${theme.fonts.bold};
  color: #fff;
`;

export const ScoreBody = styled.View<ScoreProps>`
  border-color: ${props => props.color};
  border-width: 2px;
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 16px;
  /* flex: 1;
  width: 100%; */
  width: 100%;
  /* background-color: tomato; */
  min-height: 100px;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  gap: 8px;
`;
