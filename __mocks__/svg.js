// SVG files become components through react-native-svg-transformer in
// Metro; in jest each one is a component that renders nothing.
const SvgMock = () => null;
module.exports = SvgMock;
module.exports.default = SvgMock;
