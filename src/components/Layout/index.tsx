import React from 'react';
import {FooterWrapper, HeaderWrapper, ScrollViewWrapper} from './styles';
import {View} from 'react-native';

// import { Container } from './styles';

interface LayoutProps {
  headerComponents: React.ReactNode[];
  children: React.ReactNode;
  footerComponent?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({
  headerComponents,
  children,
  footerComponent,
}) => {
  return (
    <View style={{flex: 1, backgroundColor: '#121320'}}>
      <View style={{flex: 1}}>
        <HeaderWrapper>{headerComponents}</HeaderWrapper>
        <ScrollViewWrapper>{children}</ScrollViewWrapper>
        {footerComponent && <FooterWrapper>{footerComponent}</FooterWrapper>}
      </View>
    </View>
  );
};

export default Layout;
