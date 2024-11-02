import styled from 'styled-components/native';

export const Background = styled.Image`
  width: 100%;
  flex: 8%;
`;

export const WordStyle = styled.Text`
  font-size: 24px;
  line-height: 25px;
  color: #fff;
  text-transform: capitalize;
`;

export const ContentWrapper = styled.View`
  padding: 25px;
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
  background: #000;
`;

export const Backdrop = styled.View`
  position: absolute;
  height: 100%;
  width: 100%;
  background: #121320bb;
`;

export const HalfModal = styled.View`
  width: 100%;
  height: auto;
  margin-top: auto;
`;
