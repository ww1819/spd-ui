<template>
  <!-- 组织机构授权：TreeSelect 多选勾选（对齐 antd TreeSelect treeCheckable） -->
  <el-dialog
    v-dialogDrag
    :title="menuAuthTitle"
    :visible.sync="openMenu"
    width="720px"
    top="8vh"
    custom-class="hc-org-auth-dialog"
    append-to-body
    :modal="false"
    :close-on-click-modal="false"
  >
    <div class="hc-org-auth-pane">
      <div class="user-auth-pane-toolbar">
        <span class="hc-org-auth-count">
          {{ (menuSelectedIds || []).length }} 项已选
        </span>
        <el-button size="mini" @click="handleMenuSelectAll(true)">全选</el-button>
        <el-button size="mini" @click="handleMenuSelectAll(false)">取消</el-button>
        <el-checkbox v-model="menuParentChildLinked" style="margin-left: 4px;">父子联动</el-checkbox>
      </div>
      <treeselect
        ref="menuTreeSelect"
        v-model="menuSelectedIds"
        :options="menuOptions"
        :normalizer="normalizer"
        :multiple="true"
        :searchable="true"
        :clearable="true"
        :flat="!menuParentChildLinked"
        value-consists-of="ALL"
        :always-open="true"
        :default-expand-level="1"
        :limit="3"
        :limit-text="limitText"
        placeholder="请选择菜单"
        search-prompt-text="输入菜单名称搜索"
        no-results-text="无匹配菜单"
        no-options-text="暂无菜单"
        :max-height="360"
        class="hc-org-auth-treeselect"
      />
    </div>
    <div slot="footer" class="dialog-footer hc-org-auth-footer">
      <el-button type="primary" icon="el-icon-check" class="spd-btn spd-btn--primary" @click="submitMenuForm">保 存</el-button>
      <el-button icon="el-icon-close" class="spd-btn spd-btn--secondary" @click="openMenu = false">取 消</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import Treeselect from '@riophae/vue-treeselect'
import '@riophae/vue-treeselect/dist/vue-treeselect.css'

export default {
  name: 'HcCustomerMenuDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'HcCustomer')],
  components: { Treeselect },
  inheritAttrs: false,
  computed: {
    menuAuthTitle() {
      const form = this.menuForm || {}
      const code = form.customerId || '-'
      const name = form.customerName || '-'
      return `授权 机构编码 ${code} 机构名称 ${name}`
    }
  },
  methods: {
    normalizer(node) {
      return {
        id: node.menuId != null ? node.menuId : node.id,
        label: node.menuName != null ? node.menuName : node.label,
        children: node.children && node.children.length ? node.children : undefined
      }
    },
    limitText(count) {
      return `和另外 ${count} 项`
    }
  }
}
</script>

<style>
.hc-org-auth-dialog.el-dialog {
  width: 720px !important;
  height: 620px !important;
  max-height: 620px !important;
  margin: 0 !important;
  display: flex !important;
  flex-direction: column;
  box-shadow: 0 8px 28px rgba(16, 24, 40, 0.18);
  border: 1px solid #e8ecf1;
  border-radius: 8px;
  overflow: hidden;
  top: 10vh;
  left: 50%;
  transform: translateX(-50%);
}

.hc-org-auth-dialog .el-dialog__header {
  flex-shrink: 0;
  padding: 14px 16px;
  border-bottom: 1px solid var(--spd-side-theme, #2C569A);
  background: var(--spd-side-theme, #2C569A);
  cursor: move;
  user-select: none;
}

.hc-org-auth-dialog .el-dialog__title {
  font-size: 16px;
  font-weight: 600;
  color: var(--spd-side-theme-on, #fff);
  line-height: 1.4;
}

.hc-org-auth-dialog .el-dialog__headerbtn {
  top: 14px;
  right: 16px;
}

.hc-org-auth-dialog .el-dialog__headerbtn .el-dialog__close {
  color: var(--spd-side-theme-on, #fff);
  opacity: 0.85;
  font-size: 16px;
}

.hc-org-auth-dialog .el-dialog__headerbtn:hover .el-dialog__close {
  color: var(--spd-side-theme-on, #fff);
  opacity: 1;
}

.hc-org-auth-dialog .el-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  height: auto !important;
  max-height: none !important;
  overflow: hidden;
  padding: 10px 16px 4px;
  display: flex;
  flex-direction: column;
}

.hc-org-auth-dialog .el-dialog__footer {
  flex-shrink: 0;
  padding: 10px 16px 14px;
  border-top: 1px solid #EBEEF5;
  background: #fff;
  text-align: center !important;
  display: flex !important;
  justify-content: center !important;
  align-items: center;
}

.hc-org-auth-dialog .el-dialog__footer .dialog-footer,
.hc-org-auth-dialog .el-dialog__footer .hc-org-auth-footer {
  display: flex !important;
  justify-content: center !important;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin: 0 auto;
  float: none !important;
  text-align: center;
}

.hc-org-auth-dialog .hc-org-auth-pane {
  height: 100%;
  min-height: 420px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.hc-org-auth-dialog .user-auth-pane-toolbar {
  flex-shrink: 0;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.hc-org-auth-dialog .hc-org-auth-count {
  min-width: 72px;
  font-size: 13px;
  color: #606266;
}

.hc-org-auth-dialog .hc-org-auth-treeselect {
  flex: 1;
  min-height: 0;
}

.hc-org-auth-dialog .hc-org-auth-treeselect .vue-treeselect__control {
  min-height: 36px;
}

.hc-org-auth-dialog .hc-org-auth-treeselect .vue-treeselect__menu {
  border-radius: 4px;
  box-shadow: none;
  border: 1px solid #e4e7ed;
}

.hc-org-auth-dialog .hc-org-auth-treeselect.vue-treeselect--open .vue-treeselect__control {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
}
</style>
