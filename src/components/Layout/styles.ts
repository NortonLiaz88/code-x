import styled from 'styled-components/native';
import theme from '../../styles/theme';

export const HeaderWrapper = styled.View`
  justify-content: space-between;
  align-items: center;
  flex-direction: row;
  padding: 16px 24px;
`;

export const HeaderTitle = styled.Text`
  color: #fff;
  font-family: ${theme.fonts.extraBold};
  text-align: center;
  font-size: 20px;
  letter-spacing: 1px;
`;

export const SizedBox = styled.View`
  width: 40px;
  height: 40px;
`;

export const ScrollViewWrapper = styled.ScrollView`
  padding: 0 24px;
`;

export const FooterWrapper = styled.View`
  padding: 16px 24px;
`;
