import styled from 'styled-components/native';
import {Touchable} from '../Touchable';

// 48 dp target, in the same place as AppHeader's back chevron.
export const HeaderWrapper = styled(Touchable)`
  width: 48px;
  height: 48px;
  margin: 8px 2px;
  border-radius: 12px;
  align-items: center;
  justify-content: center;
`;
