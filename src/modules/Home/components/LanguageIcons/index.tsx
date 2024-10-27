import CPlusPlus from '../../../../assets/vectors/languages/cplusplus.svg';
import CSharp from '../../../../assets/vectors/languages/csharp.svg';
import Java from '../../../../assets/vectors/languages/java.svg';
import JavaScript from '../../../../assets/vectors/languages/js.svg';
import PHP from '../../../../assets/vectors/languages/php.svg';
import Kotly from '../../../../assets/vectors/languages/kotlin.svg';
import R from '../../../../assets/vectors/languages/r.svg';
import Rust from '../../../../assets/vectors/languages/rust.svg';
import Ruby from '../../../../assets/vectors/languages/ruby.svg';
import TypeScript from '../../../../assets/vectors/languages/ts.svg';
import Python from '../../../../assets/vectors/languages/python.svg';
import {Language} from '../../../../enums';
import {RFValue} from 'react-native-responsive-fontsize';

export const renderLanguageIcon = (language: Language) => {
  switch (language) {
    case Language.CPlusPlus:
      return <CPlusPlus width={RFValue(30)} height={RFValue(30)} />;
    case Language.CSharp:
      return <CSharp width={RFValue(30)} height={RFValue(30)} />;
    case Language.Java:
      return <Java width={RFValue(30)} height={RFValue(30)} />;
    case Language.JavaScript:
      return <JavaScript width={RFValue(30)} height={RFValue(30)} />;
    case Language.PHP:
      return <PHP width={RFValue(30)} height={RFValue(30)} />;
    case Language.Kotlin:
      return <Kotly width={RFValue(30)} height={RFValue(30)} />;
    case Language.R:
      return <R width={RFValue(30)} height={RFValue(30)} />;
    case Language.Rust:
      return <Rust width={RFValue(30)} height={RFValue(30)} />;
    case Language.Ruby:
      return <Ruby width={RFValue(30)} height={RFValue(30)} />;
    case Language.TypeScript:
      return <TypeScript width={RFValue(30)} height={RFValue(30)} />;
    case Language.Python:
      return <Python width={RFValue(30)} height={RFValue(30)} />;
    default:
      return null;
  }
};
