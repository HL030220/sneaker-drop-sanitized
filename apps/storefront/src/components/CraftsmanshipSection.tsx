import { COLORWAY_META } from "../lib/colorways"
import type { ColorwayKey } from "../types/raffle"

interface CraftsmanshipSectionProps {
  colorway: ColorwayKey
}

export function CraftsmanshipSection({ colorway }: CraftsmanshipSectionProps) {
  const assets = COLORWAY_META[colorway].assets

  return (
    <section className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-12 py-16 border-t border-hairline space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-hairline">
        <div>
          <div className="font-mono text-xs text-cyan-400 tracking-widest uppercase">
            LABORATORY CRAFTSMANSHIP &amp; MATERIAL DECONSTRUCTION
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-bone uppercase mt-1">
            极光鞋工学与先锋材质解构
          </h2>
        </div>
        <div className="font-mono text-xs text-ash tracking-wider max-w-sm text-right hidden md:block">
          ARCHITECTURAL DISSECTION OF 2 MULTI-LAYER TECHNICAL SUB-ASSEMBLIES.
        </div>
      </div>

      {/* SPEC 01 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center bg-surface p-4 sm:p-8 rounded border border-hairline">
        <div className="lg:col-span-6 relative">
          <div className="relative rounded overflow-hidden border border-hairline bg-obsidian aspect-[16/10] group">
            <img
              alt="Upper Architecture macro view"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              decoding="async"
              loading="lazy"
              src={assets.macroUpper}
            />
            <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 px-2 py-0.5 sm:py-1 bg-obsidian/80 backdrop-blur-sm font-mono text-[9px] sm:text-[10px] text-bone tracking-widest uppercase rounded border border-hairline">
              SPEC 01 // UPPER ARCHITECTURE
            </div>
          </div>
          <div className="mt-2.5 sm:mt-0 sm:absolute sm:bottom-4 sm:right-4 bg-obsidian/90 backdrop-blur-md p-3 rounded border border-cyan-400/50 sm:max-w-[210px]">
            <div className="flex items-center justify-between text-cyan-300 font-mono text-[9px] mb-1">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                OPTICAL LOUPE 4.0X
              </span>
              <span>420-680NM</span>
            </div>
            <p className="font-mono text-[10px] sm:text-[9px] text-bone/90 leading-snug sm:leading-tight">
              高频微缝双色动力引线，在多角度光影折射中呈现连续偏光层次。
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div>
            <span className="font-mono text-xs text-cyan-400 tracking-widest uppercase">
              SECTION 01 / 鞋身鞋面
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-bone mt-1">
              极光偏光微织物与液态电镀流线饰片
            </h3>
            <p className="text-ash text-xs sm:text-[13px] leading-[1.6] mt-2 max-w-[62ch]">
              鞋面由经过 16 次梯度浸染的连续变色织线经纬编织而成，配合液态金属铬系真空电镀热熔骨架，在运动受力与光线流转中呈现出细腻通透的动态多向偏光。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">产地与工坊来源</span>
              <span className="text-bone font-medium">意大利米兰高新织物实验室</span>
            </div>
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">偏光响应波长</span>
              <span className="text-cyan-300 font-medium">420nm - 680nm 连续光谱</span>
            </div>
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">车缝线规格与密度</span>
              <span className="text-bone font-medium">8 针 / 英寸 双色高强动力线</span>
            </div>
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">表面耐久性处理</span>
              <span className="text-bone font-medium">纳米疏水防刮防污电镀涂层</span>
            </div>
          </div>
        </div>
      </div>

      {/* SPEC 02：聚焦 3K 碳纤与中底抗扭结构 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center bg-surface p-4 sm:p-8 rounded border border-hairline">
        <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
          <div>
            <span className="font-mono text-xs text-rose-400 tracking-widest uppercase">
              SECTION 02 / 底盘与中底抗扭
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-bone mt-1">
              全掌幻彩 3K 碳纤抗扭片 &amp; 镂空缓震架构
            </h3>
            <p className="text-ash text-xs sm:text-[13px] leading-[1.6] mt-2 max-w-[62ch]">
              底盘中置贯穿式 Toray 航空级碳纤维抗扭稳定架构，配合高硬度透明聚氨酯气室保护封装，兼顾轻量化切削与高强度侧向抗扭刚度，并独立激光蚀刻 001–500 限量编号。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">纤维标号与工艺</span>
              <span className="text-bone font-medium">Toray T-700 航空级 3K 偏光编织</span>
            </div>
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">底盘抗弯刚度</span>
              <span className="text-rose-300 font-medium">42.5 N·m TORSION RIGIDITY</span>
            </div>
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">中底缓震结构</span>
              <span className="text-bone font-medium">双密度渐变 PU 镂空气室</span>
            </div>
            <div className="p-3 bg-surface-elevated rounded border border-hairline">
              <span className="block text-[10px] text-ash uppercase">序列物理刻印</span>
              <span className="text-bone font-medium">激光微孔独立刻号 (001-500)</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative order-1 lg:order-2">
          <div className="relative rounded overflow-hidden border border-hairline bg-obsidian aspect-[16/10] group">
            <img
              alt="Skeletal Chassis & 3K Carbon macro view"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              decoding="async"
              loading="lazy"
              src={assets.macroChassis}
            />
            <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 px-2 py-0.5 sm:py-1 bg-obsidian/80 backdrop-blur-sm font-mono text-[9px] sm:text-[10px] text-bone tracking-widest uppercase rounded border border-hairline">
              SPEC 02 // SKELETAL CHASSIS
            </div>
          </div>
          <div className="mt-2.5 sm:mt-0 sm:absolute sm:bottom-4 sm:left-4 bg-obsidian/90 backdrop-blur-md p-3 rounded border border-rose-400/50 sm:max-w-[210px]">
            <div className="flex items-center justify-between text-rose-300 font-mono text-[9px] mb-1">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                MAGNIFY 3.5X
              </span>
              <span>3K CARBON</span>
            </div>
            <p className="font-mono text-[10px] sm:text-[9px] text-bone/90 leading-snug sm:leading-tight">
              高硬度透明聚氨酯窗口下封装的 3K 碳纤编织抗扭中桥。
            </p>
          </div>
        </div>
      </div>

      {/* 精简版 3 步限量抽签流程条 */}
      <div className="bg-surface p-6 rounded border border-hairline">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-hairline">
          <span className="font-mono text-xs text-cyan-400 tracking-widest uppercase">
            ALLOCATION PROCESS // 限量发售与抽签流程
          </span>
          <span className="font-mono text-[11px] text-ash">
            FAIR DRAW · NO PRE-AUTHORIZATION
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 font-mono text-xs">
          <div className="md:col-span-4 space-y-1.5">
            <div className="text-cyan-400 font-bold">01 / 选码登记</div>
            <p className="text-ash font-body leading-relaxed">
              登录账号并选择心仪配色与可用尺码，填写收货信息提交登记，数据库强制约束每账号限抽 1 签。
            </p>
          </div>
          <div className="md:col-span-4 space-y-1.5">
            <div className="text-purple-400 font-bold">02 / 服务端随机开奖</div>
            <p className="text-ash font-body leading-relaxed">
              发售截止后由服务端按各尺码实时库存执行加密随机抽选，并在「我的抽签」即时同步中签结果。
            </p>
          </div>
          <div className="md:col-span-4 space-y-1.5">
            <div className="text-rose-400 font-bold">03 / 中签 Stripe 结算</div>
            <p className="text-ash font-body leading-relaxed">
              中签后直接进入专属结算页通过 Stripe 完成付款，系统原子扣减库存并生成正式订单凭据。
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
