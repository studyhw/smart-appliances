import React from 'react';
import { showToast } from '../lib/toast';

const INFO_MS = 4200;

type FooterItem = { label: string; message: string };

const SECTIONS: { heading: string; items: FooterItem[] }[] = [
  {
    heading: '购物指南',
    items: [
      {
        label: '购物流程',
        message:
          '【购物流程】浏览商品 → 加入购物车 → 填写收货信息 → 确认订单并支付 → 可在「个人中心-订单」查看物流与状态。',
      },
      {
        label: '支付方式',
        message:
          '【支付方式】支持微信支付、支付宝、银行卡等常见方式；支付环节由合规第三方支付机构处理，请放心使用。',
      },
      {
        label: '配送政策',
        message:
          '【配送政策】付款成功后一般 1～3 个工作日内安排发货，偏远地区可能顺延；具体以订单详情页物流信息为准。',
      },
    ],
  },
  {
    heading: '售后服务',
    items: [
      {
        label: '退换货政策',
        message:
          '【退换货政策】签收后 7 日内可申请退换（质量问题按国家规定执行）；请保持商品及包装完好，详情可联系在线客服。',
      },
      {
        label: '保修条例',
        message:
          '【保修条例】保修期限与范围以商品说明书及国家「三包」规定为准；请保留订单记录，凭订单享受官方售后支持。',
      },
      {
        label: '联系客服',
        message:
          '【联系客服】客服热线 400-000-0000（示例），工作日 9:00–18:00；您也可在「个人中心」查看订单并发起咨询。',
      },
    ],
  },
  {
    heading: '关于我们',
    items: [
      {
        label: '公司简介',
        message:
          '【公司简介】SmartHome 专注智能家电与家居体验，致力于用可靠产品与透明服务，让科技更贴近生活。',
      },
      {
        label: '加入我们',
        message:
          '【加入我们】欢迎投递简历至 HR 邮箱（示例）：careers@smarthome.example，请在邮件标题注明应聘岗位。',
      },
      {
        label: '法律声明',
        message:
          '【法律声明】本站展示的商品信息仅供参考，不构成要约；最终权利义务以实际订单、电子协议及法律法规为准。',
      },
    ],
  },
];

export function Footer() {
  const handleTip = (message: string) => {
    showToast(message, 'info', INFO_MS);
  };

  return (
    <footer className="bg-gray-50 border-t border-gray-100 py-12 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">
                S
              </div>
              <span className="text-xl font-bold text-gray-900">SmartHome</span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed">
              为您提供高品质、智能化的家电产品，让科技服务于生活，提升您的家庭幸福感。
            </p>
          </div>

          {SECTIONS.map((section) => (
            <div key={section.heading}>
              <h4 className="font-bold text-gray-900 mb-4">{section.heading}</h4>
              <ul className="space-y-2 text-sm text-gray-500">
                {section.items.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleTip(item.message)}
                      className="text-left w-full hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="pt-12 mt-12 border-t border-gray-200 text-center text-xs text-gray-400">
          © 2026 SmartHome Appliances. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
