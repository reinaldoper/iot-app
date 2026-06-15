import Svg, { Circle, Path } from 'react-native-svg';

export default function Logo({ size = 80 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      
      <Circle cx="50" cy="50" r="45" stroke="#22D3EE" strokeWidth="4" fill="none" />

      
      <Circle cx="50" cy="50" r="6" fill="#22D3EE" />

      
      <Path
        d="M30 50a20 20 0 0 1 40 0"
        stroke="#22D3EE"
        strokeWidth="3"
        fill="none"
      />
      <Path
        d="M20 50a30 30 0 0 1 60 0"
        stroke="#22D3EE"
        strokeWidth="2"
        fill="none"
        opacity="0.5"
      />
    </Svg>
  );
}