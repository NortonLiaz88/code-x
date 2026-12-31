import styled from 'styled-components/native';
import {Touchable} from '../Touchable';

export const ProgressWrapper = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 0px 16px;
`;

export const IconWrapper = styled(Touchable)``;

export const SizedBox = styled.View`
  width: 32px;
  height: 32px;
`;
