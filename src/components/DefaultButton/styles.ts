import styled from 'styled-components/native';
import {Touchable} from '../Touchable';

// 52 dp: above the 48 dp touch minimum with room for the text.
export const Container = styled(Touchable)`
  width: 100%;
  min-height: 52px;
`;
