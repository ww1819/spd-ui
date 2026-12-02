import Vue from 'vue'
import Router from 'vue-router'

Vue.use(Router)

/* Layout */
import Layout from '@/layout'

/**
 * Note: 路由配置项
 *
 * hidden: true                     // 当设置 true 的时候该路由不会再侧边栏出现 如401，login等页面，或者如一些编辑页面/edit/1
 * alwaysShow: true                 // 当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式--如组件页面
 *                                  // 只有一个时，会将那个子路由当做根路由显示在侧边栏--如引导页面
 *                                  // 若你想不管路由下面的 children 声明的个数都显示你的根路由
 *                                  // 你可以设置 alwaysShow: true，这样它就会忽略之前定义的规则，一直显示根路由
 * redirect: noRedirect             // 当设置 noRedirect 的时候该路由在面包屑导航中不可被点击
 * name:'router-name'               // 设定路由的名字，一定要填写不然使用<keep-alive>时会出现各种问题
 * query: '{"id": 1, "name": "ry"}' // 访问路由的默认传递参数
 * roles: ['admin', 'common']       // 访问路由的角色权限
 * permissions: ['a:a:a', 'b:b:b']  // 访问路由的菜单权限
 * meta : {
    noCache: true                   // 如果设置为true，则不会被 <keep-alive> 缓存(默认 false)
    title: 'title'                  // 设置该路由在侧边栏和面包屑中展示的名字
    icon: 'svg-name'                // 设置该路由的图标，对应路径src/assets/icons/svg
    breadcrumb: false               // 如果设置为false，则不会在breadcrumb面包屑中显示
    activeMenu: '/system/user'      // 当路由设置了该属性，则会高亮相对应的侧边栏。
  }
 */

// 公共路由
export const constantRoutes = [
  {
    path: '/redirect',
    component: Layout,
    hidden: true,
    children: [
      {
        path: '/redirect/:path(.*)',
        component: () => import('@/views/redirect')
      }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/login'),
    hidden: true
  },
  {
    path: '/sso-callback',
    component: () => import('@/views/sso-callback'),
    hidden: true
  },
  {
    path: '/register',
    component: () => import('@/views/register'),
    hidden: true
  },
  {
    path: '/404',
    component: () => import('@/views/error/404'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401'),
    hidden: true
  },
  {
    path: '/print/inbound',
    component: () => import('@/views/inWarehouse/audit/InboundPrintPage'),
    hidden: true,
    meta: { title: '入库单打印' }
  },
  {
    path: '/print/outbound',
    component: () => import('@/views/warehouse/print/StockDocPrintPage'),
    hidden: true,
    meta: { title: '出库单打印' }
  },
  {
    path: '/print/refund-depot',
    component: () => import('@/views/warehouse/print/StockDocPrintPage'),
    hidden: true,
    meta: { title: '退库单打印' }
  },
  {
    path: '/print/refund-goods',
    component: () => import('@/views/warehouse/print/StockDocPrintPage'),
    hidden: true,
    meta: { title: '退货单打印' }
  },
  {
    path: '/print/gz-acceptance',
    component: () => import('@/views/gzOrder/audit/GzAcceptancePrintPage'),
    hidden: true,
    meta: { title: '高值备货验收打印' }
  },
  {
    path: '/print/gz-barcode',
    component: () => import('@/views/gzOrder/apply/GzBarcodePrintPage'),
    hidden: true,
    meta: { title: '高值条码打印' }
  },
  {
    path: '/print/inventory-detail',
    component: () => import('@/views/warehouse/inventory/InventoryDetailPrintPage'),
    hidden: true,
    meta: { title: '库存明细打印预览' }
  },
  {
    path: '/print/inventory-summary',
    component: () => import('@/views/warehouse/inventory/InventorySummaryPrintPage'),
    hidden: true,
    meta: { title: '库存汇总打印预览' }
  },
  {
    path: '/foundation/msun-probe',
    component: Layout,
    hidden: true,
    children: [
      {
        path: 'index',
        component: () => import('@/views/foundation/msunProbe/index'),
        name: 'MsunHisProbe',
        meta: { title: '众阳HIS接口联调', activeMenu: '/foundation/depart' }
      }
    ]
  },
  {
    path: '/tool/gaopayi-debug',
    component: Layout,
    hidden: true,
    children: [
      {
        path: 'index',
        component: () => import('@/views/tool/gaopayiDebug/index'),
        name: 'GaopayiDebug',
        meta: { title: '高拍仪调试' }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    redirect: 'index',
    // 首页仍可从 Logo/页签进入，但不在左侧一级菜单展示
    hidden: true,
    children: [
      {
        path: 'index',
        component: () => import('@/views/index'),
        name: 'Index',
        meta: { title: '首页', icon: 'dashboard', affix: true }
      }
    ]
  },
  {
    path: '/user',
    component: Layout,
    hidden: true,
    redirect: 'noredirect',
    children: [
      {
        path: 'profile',
        component: () => import('@/views/system/user/profile/index'),
        name: 'Profile',
        meta: { title: '个人中心', icon: 'user' }
      }
    ]
  },
  {
    path: '/test',
    component: Layout,
    hidden: true,
    children: [
      {
        path: 'departmentInventory',
        component: () => import('@/views/test/departmentInventoryTest'),
        name: 'DepartmentInventoryTest',
        meta: { title: '科室库存查询测试' }
      }
    ]
  },
    {
      path: '/tenant-switch',
      component: Layout,
      hidden: true,
      children: [
        {
          path: 'index',
          component: () => import('@/views/system/tenantSwitch/index'),
          name: 'TenantSwitch',
          meta: { title: '租户切换', icon: 'peoples' }
        }
      ]
    },
    {
      path: '/system/license',
      component: Layout,
      hidden: true,
      children: [
        {
          path: '',
          component: () => import('@/views/system/license/index'),
          name: 'SystemLicensePage',
          meta: { title: '离线授权', icon: 'password' }
        }
      ]
    }
]

// 动态路由，基于用户权限动态去加载
export const dynamicRoutes = [
  {
    path: '/system/user-auth',
    component: Layout,
    hidden: true,
    permissions: ['system:user:edit'],
    children: [
      {
        path: 'role/:userId(\\d+)',
        component: () => import('@/views/system/user/authRole'),
        name: 'AuthRole',
        meta: { title: '分配角色', activeMenu: '/system/user' }
      }
    ]
  },
  {
    path: '/system/role-auth',
    component: Layout,
    hidden: true,
    permissions: ['system:role:edit'],
    children: [
      {
        path: 'user/:roleId(\\d+)',
        component: () => import('@/views/system/role/authUser'),
        name: 'AuthUser',
        meta: { title: '分配用户', activeMenu: '/system/role' }
      }
    ]
  },
  {
    path: '/system/dict-data',
    component: Layout,
    hidden: true,
    permissions: ['system:dict:list'],
    children: [
      {
        path: 'index/:dictId(\\d+)',
        component: () => import('@/views/system/dict/data'),
        name: 'Data',
        meta: { title: '字典数据', activeMenu: '/system/dict' }
      }
    ]
  },
  {
    path: '/monitor/job-log',
    component: Layout,
    hidden: true,
    permissions: ['monitor:job:list'],
    children: [
      {
        path: 'index/:jobId(\\d+)',
        component: () => import('@/views/monitor/job/log'),
        name: 'JobLog',
        meta: { title: '调度日志', activeMenu: '/monitor/job' }
      }
    ]
  },
  {
    path: '/tool/gen-edit',
    component: Layout,
    hidden: true,
    permissions: ['tool:gen:edit'],
    children: [
      {
        path: 'index/:tableId(\\d+)',
        component: () => import('@/views/tool/gen/editTable'),
        name: 'GenEdit',
        meta: { title: '修改生成配置', activeMenu: '/tool/gen' }
      }
    ]
  },
  {
    path: '/caigou',
    component: Layout,
    redirect: 'noRedirect',
    name: 'Caigou',
    meta: { title: '采购管理', icon: 'shopping' },
    children: [
      {
        path: 'jihua',
        component: () => import('@/views/caigou/jihua/index'),
        name: 'CaigouJihua',
        meta: { title: '采购计划', icon: 'list' }
      },
      {
        path: 'jihuaAudit',
        component: () => import('@/views/caigou/jihua/audit/index'),
        name: 'CaigouJihuaAudit',
        meta: { title: '采购计划审核', icon: 'audit' }
      },
      {
        path: 'dingdan',
        component: () => import('@/views/caigou/dingdan/index'),
        name: 'CaigouDingdan',
        meta: { title: '采购订单', icon: 'list' }
      },
      {
        path: 'shenhe',
        component: () => import('@/views/caigou/shenhe/index'),
        name: 'CaigouShenhe',
        meta: { title: '订单审查', icon: 'audit' }
      },
      {
        path: 'publish',
        component: () => import('@/views/caigou/publish/index'),
        name: 'CaigouPublish',
        meta: { title: '订单发布', icon: 'list' }
      }
    ]
  },
  {
    path: '/gz',
    component: Layout,
    redirect: 'noRedirect',
    name: 'Gz',
    meta: { title: '高值管理', icon: 'shopping' },
    children: [
      {
        path: 'apply',
        component: () => import('@/views/gzOrder/apply/index'),
        name: 'Apply',
        meta: { title: '入库申请', icon: 'list' }
      },
      {
        path: 'audit',
        component: () => import('@/views/gzOrder/audit/index'),
        name: 'Audit',
        meta: { title: '入库审核', icon: 'audit' }
      },
      {
        path: 'goodsApply',
        component: () => import('@/views/gzOrder/goodsApply/index'),
        name: 'GoodsApply',
        meta: { title: '退货申请', icon: 'list' }
      },
      {
        path: 'refund',
        component: () => import('@/views/gzOrder/refund/index'),
        name: 'Refund',
        meta: { title: '备货退货', icon: 'international' }
      },
      {
        path: 'follow',
        component: () => import('@/views/gzOrder/follow/index'),
        name: 'GzOrderFollow',
        meta: { title: '跟台管理', icon: 'list' }
      }
    ]
  }
]

// 防止连续点击多次路由报错
let routerPush = Router.prototype.push;
let routerReplace = Router.prototype.replace;
// push
Router.prototype.push = function push(location) {
  return routerPush.call(this, location).catch(err => err)
}
// replace
Router.prototype.replace = function push(location) {
  return routerReplace.call(this, location).catch(err => err)
}

const router = new Router({
  mode: 'history', // 去掉url中的#
  scrollBehavior: () => ({ y: 0 }),
  routes: constantRoutes
})

/**
 * 懒加载 chunk 失败（前端发版后旧页仍开着，点打印等路由会白屏）。
 * 整页刷新一次拉新 index/chunk；10s 内不重复刷，避免死循环。
 */
router.onError((error) => {
  const msg = (error && error.message) || String(error || '')
  const isChunkFail =
    /Loading chunk [\d]+ failed/i.test(msg) ||
    /Loading CSS chunk [\d]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg)
  if (!isChunkFail) {
    return
  }
  const key = 'spd_chunk_reload'
  const last = Number(sessionStorage.getItem(key) || 0)
  const now = Date.now()
  if (now - last < 10000) {
    return
  }
  sessionStorage.setItem(key, String(now))
  window.location.reload()
})

export default router
