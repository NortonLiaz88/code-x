import React from 'react';
import {FooterWrapper, HeaderWrapper, ScrollViewWrapper} from './styles';
import {StyleSheet, View} from 'react-native';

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
    <View style={styles.screen}>
      <View style={styles.fill}>
        <HeaderWrapper>{headerComponents}</HeaderWrapper>
        <ScrollViewWrapper>{children}</ScrollViewWrapper>
        {footerComponent && <FooterWrapper>{footerComponent}</FooterWrapper>}
      </View>
    </View>
  );
};

export default Layout;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#121320',
  },
  fill: {
    flex: 1,
  },
});
