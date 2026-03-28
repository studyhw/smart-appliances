import React from 'react';
import { motion } from 'framer-motion';

// 合作伙伴数据
const partners = [
  { id: 1, name: 'DEERMA', color: '#00A0E9' },
  { id: 2, name: 'DESSMANN', subName: '德施曼·智能锁', color: '#333' },
  { id: 3, name: 'Deye', subName: '德业', color: '#0066CC' },
  { id: 4, name: '灯筒', color: '#4CAF50' },
  { id: 5, name: '叮零', subName: 'dingsmart', color: '#FF6B35' },
  { id: 6, name: 'DOOYA', subName: '杜亚', color: '#8BC34A' },
  { id: 7, name: '雷士照明', color: '#00A651' },
  { id: 8, name: 'linptech', subName: '领普', color: '#333' },
  { id: 9, name: 'LOCKIN', subName: '鹿客', color: '#333' },
  { id: 10, name: 'legrand', color: '#E60012' },
  { id: 11, name: 'Aqara', color: '#00BFFF' },
  { id: 12, name: 'moorgen', color: '#333' },
  { id: 13, name: '希尔顿', subName: '灯饰', color: '#333' },
  { id: 14, name: 'miniJ', subName: '小吉', color: '#333' },
  { id: 15, name: '月影家居', color: '#1E88E5' },
  { id: 16, name: 'CHNT', subName: '正泰', color: '#0066CC' },
  { id: 17, name: '智米', subName: 'smartmi', color: '#00A0E9' },
  { id: 18, name: '云米', subName: 'VIOMI', color: '#00A0E9' },
  { id: 19, name: '石头科技', subName: 'roborock', color: '#333' },
  { id: 20, name: '追觅', subName: 'dreame', color: '#333' },
];

// 将合作伙伴分成两行
const firstRow = partners.slice(0, 10);
const secondRow = partners.slice(10, 20);

interface PartnerCardProps {
  partner: typeof partners[0];
}

const PartnerCard: React.FC<PartnerCardProps> = ({ partner }) => (
  <div className="flex-shrink-0 w-[160px] h-[80px] mx-3 bg-white rounded-xl border border-gray-100 flex flex-col items-center justify-center hover:shadow-lg hover:border-indigo-200 transition-all duration-300 cursor-pointer group">
    <span 
      className="text-lg font-bold group-hover:scale-105 transition-transform"
      style={{ color: partner.color }}
    >
      {partner.name}
    </span>
    {partner.subName && (
      <span className="text-xs text-gray-400 mt-1">{partner.subName}</span>
    )}
  </div>
);

export function PartnerLogos() {
  // 复制数据以实现无缝滚动
  const firstRowDouble = [...firstRow, ...firstRow, ...firstRow];
  const secondRowDouble = [...secondRow, ...secondRow, ...secondRow];

  return (
    <section className="py-16 overflow-hidden bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">合作伙伴</h2>
          <p className="text-gray-500">携手众多知名品牌，为您打造智能生活</p>
        </div>
      </div>

      {/* 第一行 - 向左滚动 */}
      <div className="relative mb-6">
        {/* 左侧渐变遮罩 */}
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-gray-50 to-transparent z-10 pointer-events-none" />
        {/* 右侧渐变遮罩 */}
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-gray-50 to-transparent z-10 pointer-events-none" />
        
        <motion.div
          className="flex"
          animate={{
            x: [0, -1600],
          }}
          transition={{
            x: {
              repeat: Infinity,
              repeatType: "loop",
              duration: 30,
              ease: "linear",
            },
          }}
        >
          {firstRowDouble.map((partner, index) => (
            <PartnerCard key={`row1-${partner.id}-${index}`} partner={partner} />
          ))}
        </motion.div>
      </div>

      {/* 第二行 - 向右滚动 */}
      <div className="relative">
        {/* 左侧渐变遮罩 */}
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-gray-50 to-transparent z-10 pointer-events-none" />
        {/* 右侧渐变遮罩 */}
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-gray-50 to-transparent z-10 pointer-events-none" />
        
        <motion.div
          className="flex"
          animate={{
            x: [-1600, 0],
          }}
          transition={{
            x: {
              repeat: Infinity,
              repeatType: "loop",
              duration: 35,
              ease: "linear",
            },
          }}
        >
          {secondRowDouble.map((partner, index) => (
            <PartnerCard key={`row2-${partner.id}-${index}`} partner={partner} />
          ))}
        </motion.div>
      </div>

      {/* 底部统计 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex flex-wrap justify-center gap-8 md:gap-16">
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600">261+</div>
            <div className="text-sm text-gray-500 mt-1">接入品类</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600">6000+</div>
            <div className="text-sm text-gray-500 mt-1">设备型号</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600">9000+</div>
            <div className="text-sm text-gray-500 mt-1">合作企业</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-600">5.27亿</div>
            <div className="text-sm text-gray-500 mt-1">设备激活量</div>
          </div>
        </div>
      </div>
    </section>
  );
}
